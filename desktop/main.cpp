#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <shellapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <dwmapi.h>
#include <wrl.h>
#include "WebView2.h"

#include <algorithm>
#include <cstring>
#include <string>
#include <vector>

#ifndef DWMWA_USE_IMMUTABLE_DARK_MODE
#define DWMWA_USE_IMMUTABLE_DARK_MODE 20
#endif

#define IDR_APP_HTML 101
#define IDI_APP_ICON 102

using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;

namespace {

constexpr wchar_t kWindowClassName[] = L"PVEngineeringToolboxWindow";
constexpr wchar_t kWindowTitle[] = L"光伏工程计算工具箱";
constexpr wchar_t kSingleInstanceMutex[] = L"Local\\PVEngineeringToolbox_SingleInstance";
constexpr wchar_t kVirtualOrigin[] = L"https://pvtoolbox.local/";
constexpr wchar_t kVirtualOriginPrefix[] = L"https://pvtoolbox.local/";

constexpr int kDefaultWidth = 1360;
constexpr int kDefaultHeight = 860;
constexpr int kMinWidth = 900;
constexpr int kMinHeight = 620;

HWND g_hwnd = nullptr;
std::string g_htmlBytes;
ComPtr<ICoreWebView2Environment> g_env;
ComPtr<ICoreWebView2Controller> g_controller;
ComPtr<ICoreWebView2> g_webview;
bool g_isDark = false;
int g_browserRestartCount = 0;
int g_renderReloadCount = 0;

UINT GetWindowDpi(HWND hwnd) {
    if (hwnd) {
        UINT dpi = GetDpiForWindow(hwnd);
        if (dpi > 0) return dpi;
    }
    HDC hdc = GetDC(nullptr);
    UINT dpi = hdc ? static_cast<UINT>(GetDeviceCaps(hdc, LOGPIXELSX)) : 96;
    if (hdc) ReleaseDC(nullptr, hdc);
    return dpi > 0 ? dpi : 96;
}

bool IsSystemDarkMode() {
    DWORD value = 1;
    DWORD size = sizeof(value);
    LSTATUS status = RegGetValueW(
        HKEY_CURRENT_USER,
        L"Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize",
        L"AppsUseLightTheme",
        RRF_RT_REG_DWORD,
        nullptr,
        &value,
        &size);
    if (status == ERROR_SUCCESS) {
        return value == 0;
    }
    return false;
}

void ApplyTitleBarTheme(HWND hwnd, bool dark) {
    g_isDark = dark;
    if (!hwnd) return;
    BOOL useDark = dark ? TRUE : FALSE;
    HRESULT hr = DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMUTABLE_DARK_MODE, &useDark, sizeof(useDark));
    if (FAILED(hr)) {
        constexpr DWORD kLegacyDarkModeAttr = 19;
        DwmSetWindowAttribute(hwnd, kLegacyDarkModeAttr, &useDark, sizeof(useDark));
    }
    if (g_controller) {
        ComPtr<ICoreWebView2Controller2> controller2;
        if (SUCCEEDED(g_controller.As(&controller2)) && controller2) {
            COREWEBVIEW2_COLOR bg = dark
                ? COREWEBVIEW2_COLOR{255, 17, 17, 20}
                : COREWEBVIEW2_COLOR{255, 245, 245, 247};
            controller2->put_DefaultBackgroundColor(bg);
        }
    }
}

bool LoadEmbeddedHtml(HINSTANCE hInstance) {
    HRSRC hRes = FindResourceW(hInstance, MAKEINTRESOURCEW(IDR_APP_HTML), RT_RCDATA);
    if (!hRes) return false;
    DWORD size = SizeofResource(hInstance, hRes);
    if (size == 0) return false;
    HGLOBAL hMem = LoadResource(hInstance, hRes);
    if (!hMem) return false;
    const void* data = LockResource(hMem);
    if (!data) return false;
    g_htmlBytes.assign(static_cast<const char*>(data), size);
    return true;
}

std::wstring GetAppDataRootFolder() {
    std::wstring base;
    PWSTR knownPath = nullptr;
    if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &knownPath)) && knownPath) {
        base = knownPath;
        CoTaskMemFree(knownPath);
    } else {
        wchar_t buf[MAX_PATH] = {};
        DWORD len = GetEnvironmentVariableW(L"LOCALAPPDATA", buf, MAX_PATH);
        if (len > 0 && len < MAX_PATH) {
            base = buf;
        }
    }
    if (base.empty()) {
        wchar_t tempBuf[MAX_PATH] = {};
        GetTempPathW(MAX_PATH, tempBuf);
        base = tempBuf;
    }
    if (!base.empty() && base.back() == L'\\') {
        base.pop_back();
    }
    std::wstring appDir = base + L"\\PVEngineeringToolbox";
    SHCreateDirectoryExW(nullptr, appDir.c_str(), nullptr);
    return appDir;
}

std::wstring GetUserDataFolder() {
    std::wstring folder = GetAppDataRootFolder() + L"\\WebView2";
    SHCreateDirectoryExW(nullptr, folder.c_str(), nullptr);
    return folder;
}

std::wstring GetWindowStateIniPath() {
    return GetAppDataRootFolder() + L"\\window.ini";
}

void SaveWindowPlacement(HWND hwnd) {
    if (!hwnd) return;
    WINDOWPLACEMENT wp = {};
    wp.length = sizeof(wp);
    if (!GetWindowPlacement(hwnd, &wp)) return;

    const RECT& rc = wp.rcNormalPosition;
    if ((rc.right - rc.left) < 200 || (rc.bottom - rc.top) < 150) return;

    std::wstring iniPath = GetWindowStateIniPath();
    auto writeInt = [&](const wchar_t* key, int val) {
        std::wstring s = std::to_wstring(val);
        WritePrivateProfileStringW(L"Window", key, s.c_str(), iniPath.c_str());
    };
    writeInt(L"valid", 1);
    writeInt(L"left", rc.left);
    writeInt(L"top", rc.top);
    writeInt(L"right", rc.right);
    writeInt(L"bottom", rc.bottom);
    writeInt(L"maximized", (wp.showCmd == SW_SHOWMAXIMIZED || IsZoomed(hwnd)) ? 1 : 0);
}

bool LoadWindowPlacement(RECT& outRect, bool& outMaximized) {
    std::wstring iniPath = GetWindowStateIniPath();
    if (GetPrivateProfileIntW(L"Window", L"valid", 0, iniPath.c_str()) != 1) {
        return false;
    }

    int left = GetPrivateProfileIntW(L"Window", L"left", 0, iniPath.c_str());
    int top = GetPrivateProfileIntW(L"Window", L"top", 0, iniPath.c_str());
    int right = GetPrivateProfileIntW(L"Window", L"right", 0, iniPath.c_str());
    int bottom = GetPrivateProfileIntW(L"Window", L"bottom", 0, iniPath.c_str());
    outMaximized = (GetPrivateProfileIntW(L"Window", L"maximized", 0, iniPath.c_str()) != 0);

    int width = right - left;
    int height = bottom - top;
    if (width < 400 || height < 300) {
        return false;
    }

    RECT candidate = {left, top, right, bottom};
    HMONITOR hMon = MonitorFromRect(&candidate, MONITOR_DEFAULTTONEAREST);
    MONITORINFO mi = {};
    mi.cbSize = sizeof(mi);
    if (!GetMonitorInfoW(hMon, &mi)) {
        return false;
    }

    const RECT& work = mi.rcWork;
    int workW = work.right - work.left;
    int workH = work.bottom - work.top;

    width = std::min(width, std::max(400, workW));
    height = std::min(height, std::max(300, workH));
    left = std::clamp(left, static_cast<int>(work.left), static_cast<int>(work.right) - width);
    top = std::clamp(top, static_cast<int>(work.top), static_cast<int>(work.bottom) - height);

    outRect = RECT{left, top, left + width, top + height};
    return true;
}

bool StartsWithInsensitive(const std::wstring& s, const std::wstring& prefix) {
    if (s.size() < prefix.size()) return false;
    return _wcsnicmp(s.c_str(), prefix.c_str(), prefix.size()) == 0;
}

bool IsAppHtmlUri(const std::wstring& uri) {
    if (!StartsWithInsensitive(uri, kVirtualOriginPrefix)) return false;
    std::wstring rest = uri.substr(wcslen(kVirtualOriginPrefix));
    if (rest.empty()) return true;
    if (rest[0] == L'?' || rest[0] == L'#') return true;
    if (_wcsicmp(rest.c_str(), L"index.html") == 0) return true;
    if (StartsWithInsensitive(rest, L"index.html?") || StartsWithInsensitive(rest, L"index.html#")) return true;
    return false;
}

// Extract a simple JSON string property value: "key":"value" (handles whitespace).
bool ExtractJsonStringField(const std::wstring& json, const wchar_t* key, std::wstring& outVal) {
    std::wstring pattern = std::wstring(L"\"") + key + L"\"";
    size_t pos = json.find(pattern);
    while (pos != std::wstring::npos) {
        size_t i = pos + pattern.size();
        while (i < json.size() && (json[i] == L' ' || json[i] == L'\t' || json[i] == L'\r' || json[i] == L'\n')) {
            ++i;
        }
        if (i < json.size() && json[i] == L':') {
            ++i;
            while (i < json.size() && (json[i] == L' ' || json[i] == L'\t' || json[i] == L'\r' || json[i] == L'\n')) {
                ++i;
            }
            if (i < json.size() && json[i] == L'"') {
                ++i;
                std::wstring val;
                while (i < json.size()) {
                    wchar_t ch = json[i++];
                    if (ch == L'\\' && i < json.size()) {
                        val.push_back(json[i++]);
                    } else if (ch == L'"') {
                        outVal = val;
                        return true;
                    } else {
                        val.push_back(ch);
                    }
                }
                return false;
            }
        }
        pos = json.find(pattern, pos + pattern.size());
    }
    return false;
}

void UpdateWebViewBounds() {
    if (!g_controller || !g_hwnd) return;
    RECT bounds = {};
    GetClientRect(g_hwnd, &bounds);
    g_controller->put_Bounds(bounds);
}

void OfferFallbackHtml(const wchar_t* reason) {
    wchar_t exePath[MAX_PATH] = {};
    GetModuleFileNameW(nullptr, exePath, MAX_PATH);
    PathRemoveFileSpecW(exePath);
    std::wstring fallbackHtml = std::wstring(exePath) + L"\\完整应用-双击打开.html";
    bool hasFallback = (GetFileAttributesW(fallbackHtml.c_str()) != INVALID_FILE_ATTRIBUTES);

    std::wstring msg = reason;
    if (hasFallback) {
        msg += L"\n\n是否改用默认浏览器打开备用单文件「完整应用-双击打开.html」？";
        int choice = MessageBoxW(g_hwnd, msg.c_str(), kWindowTitle, MB_ICONERROR | MB_YESNO);
        if (choice == IDYES) {
            ShellExecuteW(nullptr, L"open", fallbackHtml.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
        }
    } else {
        MessageBoxW(g_hwnd, msg.c_str(), kWindowTitle, MB_ICONERROR | MB_OK);
    }
}

void InitWebView2(HWND hwnd) {
    std::wstring userDataFolder = GetUserDataFolder();

    HRESULT hr = CreateCoreWebView2EnvironmentWithOptions(
        nullptr,
        userDataFolder.c_str(),
        nullptr,
        Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
            [hwnd](HRESULT envResult, ICoreWebView2Environment* env) -> HRESULT {
                if (FAILED(envResult) || !env) {
                    OfferFallbackHtml(
                        L"未能初始化 Microsoft Edge WebView2 运行时。\n"
                        L"请确认系统已安装 WebView2 Runtime（Windows 11 默认内置）。");
                    PostMessageW(hwnd, WM_CLOSE, 0, 0);
                    return envResult;
                }
                g_env = env;

                return env->CreateCoreWebView2Controller(
                    hwnd,
                    Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
                        [hwnd](HRESULT ctrlResult, ICoreWebView2Controller* controller) -> HRESULT {
                            if (FAILED(ctrlResult) || !controller) {
                                OfferFallbackHtml(L"无法创建 WebView2 窗口控件。");
                                PostMessageW(hwnd, WM_CLOSE, 0, 0);
                                return ctrlResult;
                            }

                            g_controller = controller;
                            g_controller->get_CoreWebView2(&g_webview);
                            ApplyTitleBarTheme(hwnd, g_isDark);
                            UpdateWebViewBounds();
                            g_controller->put_IsVisible(TRUE);

                            if (!g_webview) {
                                PostMessageW(hwnd, WM_CLOSE, 0, 0);
                                return E_FAIL;
                            }

                            ComPtr<ICoreWebView2Settings> settings;
                            if (SUCCEEDED(g_webview->get_Settings(&settings)) && settings) {
                                settings->put_IsScriptEnabled(TRUE);
                                settings->put_AreDefaultScriptDialogsEnabled(TRUE);
                                settings->put_IsWebMessageEnabled(TRUE);
                                settings->put_AreDefaultContextMenusEnabled(FALSE);
                                settings->put_AreDevToolsEnabled(FALSE);
                                settings->put_IsStatusBarEnabled(FALSE);
                                settings->put_IsBuiltInErrorPageEnabled(FALSE);

                                ComPtr<ICoreWebView2Settings3> settings3;
                                if (SUCCEEDED(settings.As(&settings3)) && settings3) {
                                    settings3->put_AreBrowserAcceleratorKeysEnabled(TRUE);
                                }
                            }

                            g_webview->AddWebResourceRequestedFilter(
                                L"https://pvtoolbox.local/*",
                                COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL);

                            EventRegistrationToken token = {};
                            g_webview->add_WebResourceRequested(
                                Callback<ICoreWebView2WebResourceRequestedEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2WebResourceRequestedEventArgs* args) -> HRESULT {
                                        if (!args || !g_env) return S_OK;
                                        ComPtr<ICoreWebView2WebResourceRequest> req;
                                        if (FAILED(args->get_Request(&req)) || !req) return S_OK;
                                        LPWSTR uriRaw = nullptr;
                                        if (FAILED(req->get_Uri(&uriRaw)) || !uriRaw) return S_OK;
                                        std::wstring uri(uriRaw);
                                        CoTaskMemFree(uriRaw);

                                        if (IsAppHtmlUri(uri)) {
                                            ComPtr<IStream> stream;
                                            stream.Attach(SHCreateMemStream(
                                                reinterpret_cast<const BYTE*>(g_htmlBytes.data()),
                                                static_cast<UINT>(g_htmlBytes.size())));
                                            if (stream) {
                                                ComPtr<ICoreWebView2WebResourceResponse> resp;
                                                if (SUCCEEDED(g_env->CreateWebResourceResponse(
                                                        stream.Get(),
                                                        200,
                                                        L"OK",
                                                        L"Content-Type: text/html; charset=utf-8\r\nCache-Control: no-cache",
                                                        &resp)) &&
                                                    resp) {
                                                    args->put_Response(resp.Get());
                                                }
                                            }
                                        } else if (_wcsicmp(uri.c_str(), L"https://pvtoolbox.local/favicon.ico") == 0) {
                                            ComPtr<ICoreWebView2WebResourceResponse> resp;
                                            if (SUCCEEDED(g_env->CreateWebResourceResponse(
                                                    nullptr, 204, L"No Content", L"", &resp)) &&
                                                resp) {
                                                args->put_Response(resp.Get());
                                            }
                                        }
                                        return S_OK;
                                    })
                                    .Get(),
                                &token);

                            g_webview->add_WebMessageReceived(
                                Callback<ICoreWebView2WebMessageReceivedEventHandler>(
                                    [hwnd](ICoreWebView2*, ICoreWebView2WebMessageReceivedEventArgs* args) -> HRESULT {
                                        if (!args) return S_OK;
                                        LPWSTR jsonRaw = nullptr;
                                        if (FAILED(args->get_WebMessageAsJson(&jsonRaw)) || !jsonRaw) return S_OK;
                                        std::wstring json(jsonRaw);
                                        CoTaskMemFree(jsonRaw);

                                        std::wstring msgType;
                                        std::wstring msgValue;
                                        if (ExtractJsonStringField(json, L"type", msgType) &&
                                            msgType == L"theme" &&
                                            ExtractJsonStringField(json, L"value", msgValue)) {
                                            if (msgValue == L"dark") {
                                                ApplyTitleBarTheme(hwnd, true);
                                            } else if (msgValue == L"light") {
                                                ApplyTitleBarTheme(hwnd, false);
                                            }
                                        }
                                        return S_OK;
                                    })
                                    .Get(),
                                &token);

                            g_webview->add_NewWindowRequested(
                                Callback<ICoreWebView2NewWindowRequestedEventHandler>(
                                    [hwnd](ICoreWebView2*, ICoreWebView2NewWindowRequestedEventArgs* args) -> HRESULT {
                                        if (!args) return S_OK;
                                        LPWSTR uriRaw = nullptr;
                                        if (SUCCEEDED(args->get_Uri(&uriRaw)) && uriRaw) {
                                            std::wstring uri(uriRaw);
                                            CoTaskMemFree(uriRaw);
                                            if ((StartsWithInsensitive(uri, L"https://") ||
                                                 StartsWithInsensitive(uri, L"http://")) &&
                                                !StartsWithInsensitive(uri, kVirtualOriginPrefix)) {
                                                ShellExecuteW(hwnd, L"open", uri.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
                                                args->put_Handled(TRUE);
                                            }
                                        }
                                        return S_OK;
                                    })
                                    .Get(),
                                &token);

                            g_webview->add_NavigationStarting(
                                Callback<ICoreWebView2NavigationStartingEventHandler>(
                                    [hwnd](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* args) -> HRESULT {
                                        if (!args) return S_OK;
                                        LPWSTR uriRaw = nullptr;
                                        if (SUCCEEDED(args->get_Uri(&uriRaw)) && uriRaw) {
                                            std::wstring uri(uriRaw);
                                            CoTaskMemFree(uriRaw);
                                            if ((StartsWithInsensitive(uri, L"https://") ||
                                                 StartsWithInsensitive(uri, L"http://")) &&
                                                !StartsWithInsensitive(uri, kVirtualOriginPrefix)) {
                                                ShellExecuteW(hwnd, L"open", uri.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
                                                args->put_Cancel(TRUE);
                                            }
                                        }
                                        return S_OK;
                                    })
                                    .Get(),
                                &token);

                            g_webview->add_PermissionRequested(
                                Callback<ICoreWebView2PermissionRequestedEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2PermissionRequestedEventArgs* args) -> HRESULT {
                                        if (!args) return S_OK;
                                        COREWEBVIEW2_PERMISSION_KIND kind = COREWEBVIEW2_PERMISSION_KIND_UNKNOWN_PERMISSION;
                                        LPWSTR uriRaw = nullptr;
                                        if (SUCCEEDED(args->get_PermissionKind(&kind)) &&
                                            SUCCEEDED(args->get_Uri(&uriRaw)) &&
                                            uriRaw) {
                                            std::wstring uri(uriRaw);
                                            CoTaskMemFree(uriRaw);
                                            if (StartsWithInsensitive(uri, kVirtualOriginPrefix) &&
                                                kind == COREWEBVIEW2_PERMISSION_KIND_CLIPBOARD_READ) {
                                                args->put_State(COREWEBVIEW2_PERMISSION_STATE_ALLOW);
                                            }
                                        }
                                        return S_OK;
                                    })
                                    .Get(),
                                &token);

                            g_webview->add_ProcessFailed(
                                Callback<ICoreWebView2ProcessFailedEventHandler>(
                                    [hwnd](ICoreWebView2*, ICoreWebView2ProcessFailedEventArgs* args) -> HRESULT {
                                        COREWEBVIEW2_PROCESS_FAILED_KIND kind =
                                            COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED;
                                        if (args) {
                                            args->get_ProcessFailedKind(&kind);
                                        }
                                        if (kind == COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED) {
                                            if (g_browserRestartCount < 1) {
                                                ++g_browserRestartCount;
                                                if (g_controller) {
                                                    g_controller->Close();
                                                    g_controller.Reset();
                                                }
                                                g_webview.Reset();
                                                g_env.Reset();
                                                InitWebView2(hwnd);
                                                return S_OK;
                                            }
                                            OfferFallbackHtml(
                                                L"WebView2 浏览器进程意外退出，无法自动恢复。");
                                            PostMessageW(hwnd, WM_CLOSE, 0, 0);
                                            return S_OK;
                                        }
                                        if (g_renderReloadCount < 2 && g_webview) {
                                            ++g_renderReloadCount;
                                            if (FAILED(g_webview->Reload())) {
                                                g_webview->Navigate(kVirtualOrigin);
                                            }
                                        } else {
                                            OfferFallbackHtml(
                                                L"页面渲染进程异常终止，已停止自动重载。");
                                        }
                                        return S_OK;
                                    })
                                    .Get(),
                                &token);

                            g_webview->Navigate(kVirtualOrigin);
                            return S_OK;
                        })
                        .Get());
            })
            .Get());

    if (FAILED(hr)) {
        OfferFallbackHtml(
            L"未能初始化 Microsoft Edge WebView2 运行时。\n"
            L"请确认系统已安装 WebView2 Runtime（Windows 11 默认内置）。");
        PostMessageW(hwnd, WM_CLOSE, 0, 0);
    }
}

LRESULT CALLBACK WindowProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_SIZE:
            if (wParam != SIZE_MINIMIZED) {
                UpdateWebViewBounds();
            }
            return 0;

        case WM_SETFOCUS:
            if (g_controller) {
                g_controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
            }
            return 0;

        case WM_DPICHANGED: {
            const RECT* suggested = reinterpret_cast<const RECT*>(lParam);
            if (suggested) {
                SetWindowPos(
                    hwnd,
                    nullptr,
                    suggested->left,
                    suggested->top,
                    suggested->right - suggested->left,
                    suggested->bottom - suggested->top,
                    SWP_NOZORDER | SWP_NOACTIVATE);
                UpdateWebViewBounds();
            }
            return 0;
        }

        case WM_GETMINMAXINFO: {
            MINMAXINFO* mmi = reinterpret_cast<MINMAXINFO*>(lParam);
            if (mmi) {
                UINT dpi = GetWindowDpi(hwnd);
                mmi->ptMinTrackSize.x = MulDiv(kMinWidth, static_cast<int>(dpi), 96);
                mmi->ptMinTrackSize.y = MulDiv(kMinHeight, static_cast<int>(dpi), 96);
            }
            return 0;
        }

        case WM_ERASEBKGND: {
            HDC hdc = reinterpret_cast<HDC>(wParam);
            RECT rc = {};
            GetClientRect(hwnd, &rc);
            HBRUSH brush = CreateSolidBrush(g_isDark ? RGB(17, 17, 20) : RGB(245, 245, 247));
            FillRect(hdc, &rc, brush);
            DeleteObject(brush);
            return 1;
        }

        case WM_DESTROY:
            SaveWindowPlacement(hwnd);
            if (g_controller) {
                g_controller->Close();
                g_controller.Reset();
            }
            g_webview.Reset();
            g_env.Reset();
            PostQuitMessage(0);
            return 0;

        default:
            return DefWindowProcW(hwnd, msg, wParam, lParam);
    }
}

}  // namespace

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE, PWSTR, int nCmdShow) {
    HANDLE hMutex = CreateMutexW(nullptr, FALSE, kSingleInstanceMutex);
    if (hMutex && GetLastError() == ERROR_ALREADY_EXISTS) {
        HWND existing = FindWindowW(kWindowClassName, nullptr);
        if (existing) {
            if (IsIconic(existing)) {
                ShowWindow(existing, SW_RESTORE);
            }
            SetForegroundWindow(existing);
        }
        CloseHandle(hMutex);
        return 0;
    }

    HRESULT coHr = CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    if (FAILED(coHr)) {
        MessageBoxW(nullptr, L"COM 初始化失败。", kWindowTitle, MB_ICONERROR | MB_OK);
        if (hMutex) CloseHandle(hMutex);
        return 1;
    }

    if (!LoadEmbeddedHtml(hInstance)) {
        MessageBoxW(nullptr, L"未能加载内嵌应用资源。", kWindowTitle, MB_ICONERROR | MB_OK);
        CoUninitialize();
        if (hMutex) CloseHandle(hMutex);
        return 1;
    }

    g_isDark = IsSystemDarkMode();

    WNDCLASSEXW wc = {};
    wc.cbSize = sizeof(wc);
    wc.style = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc = WindowProc;
    wc.hInstance = hInstance;
    wc.hIcon = LoadIconW(hInstance, MAKEINTRESOURCEW(IDI_APP_ICON));
    wc.hIconSm = static_cast<HICON>(LoadImageW(
        hInstance,
        MAKEINTRESOURCEW(IDI_APP_ICON),
        IMAGE_ICON,
        GetSystemMetrics(SM_CXSMICON),
        GetSystemMetrics(SM_CYSMICON),
        LR_DEFAULTCOLOR));
    wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    wc.lpszClassName = kWindowClassName;

    if (!RegisterClassExW(&wc)) {
        CoUninitialize();
        if (hMutex) CloseHandle(hMutex);
        return 1;
    }

    RECT initRect = {};
    bool startMaximized = false;
    if (!LoadWindowPlacement(initRect, startMaximized)) {
        UINT systemDpi = GetWindowDpi(nullptr);
        RECT workArea = {};
        if (!SystemParametersInfoW(SPI_GETWORKAREA, 0, &workArea, 0)) {
            workArea = RECT{0, 0, GetSystemMetrics(SM_CXSCREEN), GetSystemMetrics(SM_CYSCREEN)};
        }
        int workW = workArea.right - workArea.left;
        int workH = workArea.bottom - workArea.top;

        int winW = std::min(MulDiv(kDefaultWidth, static_cast<int>(systemDpi), 96), std::max(640, workW - 32));
        int winH = std::min(MulDiv(kDefaultHeight, static_cast<int>(systemDpi), 96), std::max(480, workH - 32));
        int posX = workArea.left + (workW - winW) / 2;
        int posY = workArea.top + (workH - winH) / 2;
        initRect = RECT{posX, posY, posX + winW, posY + winH};
    }

    g_hwnd = CreateWindowExW(
        WS_EX_APPWINDOW,
        kWindowClassName,
        kWindowTitle,
        WS_OVERLAPPEDWINDOW,
        initRect.left,
        initRect.top,
        initRect.right - initRect.left,
        initRect.bottom - initRect.top,
        nullptr,
        nullptr,
        hInstance,
        nullptr);

    if (!g_hwnd) {
        CoUninitialize();
        if (hMutex) CloseHandle(hMutex);
        return 1;
    }

    ApplyTitleBarTheme(g_hwnd, g_isDark);
    ShowWindow(g_hwnd, startMaximized ? SW_SHOWMAXIMIZED : nCmdShow);
    UpdateWindow(g_hwnd);

    InitWebView2(g_hwnd);

    MSG msg = {};
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }

    CoUninitialize();
    if (hMutex) CloseHandle(hMutex);
    return static_cast<int>(msg.wParam);
}

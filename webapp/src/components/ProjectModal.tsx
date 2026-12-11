import React, { useRef, useState } from 'react';
import { useProjects } from '../state/ProjectProvider';
import { useLocale } from '../i18n/LocaleContext';
import { useToast } from '../hooks/useToast';
import { CloseIcon, DownloadIcon, EditIcon, FolderIcon, PlusIcon, TrashIcon, UploadIcon } from './Icons';

export default function ProjectModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const { showToast } = useToast();
  const {
    projects,
    activeProjectId,
    createProject,
    switchProject,
    renameProject,
    deleteProject,
    exportProjectJson,
    importProjectJson,
  } = useProjects();

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  /** 删除项目需二次确认：先点垃圾桶进入待确认态，再点「确认删除」才真正删除 */
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const proj = createProject(trimmed);
    setNewName('');
    showToast(t.projectCreatedToast(proj.name), 'good');
  };

  const handleExport = (id: string, name: string) => {
    const json = exportProjectJson(id);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.replace(/[\\/:*?"<>|]/g, '_')}.pvproj.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // 大小护栏：工程文件正常在数十 KB 级，超过 2 MB 直接拒绝，避免整文件读入冻结页面/撑爆配额
    const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
    if (file.size > MAX_IMPORT_BYTES) {
      showToast(t.projectImportTooLargeToast, 'bad');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = importProjectJson(String(reader.result ?? ''));
      if (res.ok && res.project) {
        showToast(t.projectImportedToast(res.project.name), 'good');
      } else {
        showToast(t.projectImportErrorToast, 'bad');
      }
    };
    reader.onerror = () => {
      showToast(t.projectImportErrorToast, 'bad');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={t.projectsModalTitle}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-icon">
              <FolderIcon size={15} />
            </span>
            <div>
              <h2 className="modal-title">{t.projectsModalTitle}</h2>
              <div className="modal-subtitle">{t.projectsModalDesc}</div>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label={t.closeModal}>
            <CloseIcon size={15} />
          </button>
        </header>

        <div className="modal-body">
          <form className="project-create-form" onSubmit={handleCreate}>
            <input
              type="text"
              className="field-input"
              placeholder={t.projectCreatePlaceholder}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <button type="submit" className="modal-primary-btn">
              <PlusIcon size={13} />
              <span>{t.projectCreateBtn}</span>
            </button>
          </form>

          <div className="project-list">
            {projects.map((p) => {
              const isActive = p.id === activeProjectId;
              const savedCount = Object.keys(p.calcStates ?? {}).length;
              const isEditing = editingId === p.id;
              return (
                <div key={p.id} className={`project-row ${isActive ? 'active' : ''}`}>
                  {isEditing ? (
                    <div className="project-edit-row">
                      <input
                        type="text"
                        className="field-input"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const trimmed = editingName.trim();
                            if (trimmed) {
                              renameProject(p.id, trimmed);
                              showToast(t.projectRenamedToast(trimmed), 'good');
                            }
                            setEditingId(null);
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            e.stopPropagation();
                            setEditingId(null);
                          }
                        }}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="preset-btn active"
                        onClick={() => {
                          const trimmed = editingName.trim();
                          if (trimmed) {
                            renameProject(p.id, trimmed);
                            showToast(t.projectRenamedToast(trimmed), 'good');
                          }
                          setEditingId(null);
                        }}
                      >
                        {t.projectSaveBtn}
                      </button>
                      <button type="button" className="preset-btn" onClick={() => setEditingId(null)}>
                        {t.projectCancelBtn}
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="project-select-btn"
                        onClick={() => {
                          if (!isActive) {
                            switchProject(p.id);
                            showToast(t.projectSwitchedToast(p.name), 'default');
                          }
                        }}
                      >
                        <span className="project-name-row">
                          <span className="project-name">{p.name}</span>
                          {isActive ? <span className="project-active-badge">{t.projectActiveBadge}</span> : null}
                        </span>
                        <span className="project-meta">{t.projectSavedCalcsCount(savedCount)}</span>
                      </button>
                      <div className="project-row-actions">
                        {pendingDeleteId === p.id ? (
                          <>
                            <span className="project-delete-hint" role="alert">
                              {t.projectDeleteConfirmHint(p.name)}
                            </span>
                            <button
                              type="button"
                              className="preset-btn preset-btn-danger"
                              onClick={() => {
                                setPendingDeleteId(null);
                                if (!deleteProject(p.id)) {
                                  showToast(t.projectDeleteMinWarn, 'warn');
                                } else {
                                  showToast(t.projectDeletedToast, 'default');
                                }
                              }}
                            >
                              <TrashIcon size={12} />
                              <span>{t.projectDeleteConfirmBtn}</span>
                            </button>
                            <button type="button" className="preset-btn" onClick={() => setPendingDeleteId(null)}>
                              {t.projectCancelBtn}
                            </button>
                          </>
                        ) : (
                          <>
                        <button
                          type="button"
                          className="icon-ghost-btn"
                          title={t.projectRenameBtn}
                          aria-label={t.projectRenameBtn}
                          onClick={() => {
                            setEditingId(p.id);
                            setEditingName(p.name);
                          }}
                        >
                          <EditIcon size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-ghost-btn"
                          title={t.projectExportBtn}
                          aria-label={t.projectExportBtn}
                          onClick={() => handleExport(p.id, p.name)}
                        >
                          <DownloadIcon size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-ghost-btn icon-ghost-danger"
                          title={t.projectDeleteBtn}
                          aria-label={t.projectDeleteBtn}
                          onClick={() => setPendingDeleteId(p.id)}
                        >
                          <TrashIcon size={13} />
                        </button>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div className="project-io-bar">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.pvproj.json"
              className="hidden-file-input"
              onChange={handleImportFile}
            />
            <button type="button" className="preset-btn" onClick={() => fileInputRef.current?.click()}>
              <UploadIcon size={13} />
              <span>{t.projectImportBtn}</span>
            </button>
            <button
              type="button"
              className="preset-btn"
              onClick={() => {
                const curr = projects.find((p) => p.id === activeProjectId) ?? projects[0];
                handleExport(curr.id, curr.name);
              }}
            >
              <DownloadIcon size={13} />
              <span>{t.projectExportBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

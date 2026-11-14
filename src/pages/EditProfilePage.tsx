import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useMyProfessionalProfile } from '../hooks/useMyProfessionalProfile';
import { useCredentialDocument } from '../hooks/useCredentialDocument';
import { ClientProfileEditForm } from '../components/profile/edit/ClientProfileEditForm';
import { ProfessionalProfileEditForm } from '../components/profile/edit/ProfessionalProfileEditForm';
import { AvailabilityPanel } from '../components/profile/edit/AvailabilityPanel';
import { BankAccountPanel } from '../components/profile/edit/BankAccountPanel';
import { CredentialsEditList } from '../components/profile/edit/CredentialsEditList';
import { CredentialFormModal } from '../components/profile/edit/CredentialFormModal';
import { CredentialDeleteDialog } from '../components/profile/edit/CredentialDeleteDialog';
import { DeleteAccountSection } from '../components/profile/edit/DeleteAccountSection';
import { DocumentUploadModal } from '../components/profile/edit/DocumentUploadModal';
import { DocumentViewerModal } from '../components/profile/DocumentViewerModal';
import type { EditProfileTab } from '../constants/routes';
import { PageContainer } from '../components/ui/PageContainer';
import type {
  CreateCredentialRequest,
  Credential,
} from '../types/professional';

const EDIT_TABS: ReadonlyArray<{ id: EditProfileTab; label: string }> = [
  { id: 'perfil', label: 'Datos del perfil' },
  { id: 'cuenta-bancaria', label: 'Cuenta bancaria' },
  { id: 'disponibilidad', label: 'Disponibilidad' },
];

function parseTab(value: string | null): EditProfileTab {
  return EDIT_TABS.some((tab) => tab.id === value)
    ? (value as EditProfileTab)
    : 'perfil';
}

function EditClientProfileView() {
  const navigate = useNavigate();
  return (
    <PageContainer variant="reading" className="space-y-8">
      <ClientProfileEditForm onCancel={() => navigate('/mi-perfil')} />

      {/* Baja de cuenta al final de la página */}
      <DeleteAccountSection />
    </PageContainer>
  );
}

function EditProfessionalProfileView() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseTab(searchParams.get('tab'));
  // Cada pestaña se monta al visitarla por primera vez y queda montada, así
  // el formulario del perfil conserva lo escrito al cambiar de pestaña.
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<EditProfileTab>>(
    () => new Set<EditProfileTab>([activeTab])
  );
  const [isProfileDirty, setIsProfileDirty] = useState(false);
  const proHook = useMyProfessionalProfile();
  const docHook = useCredentialDocument();

  const [isCredentialModalOpen, setIsCredentialModalOpen] = useState(false);
  const [credentialToEdit, setCredentialToEdit] = useState<Credential | null>(
    null
  );
  const [credentialToDelete, setCredentialToDelete] =
    useState<Credential | null>(null);
  const [credentialForUpload, setCredentialForUpload] =
    useState<Credential | null>(null);
  const [viewingCredentialTitle, setViewingCredentialTitle] = useState(
    'Comprobante de credencial'
  );
  const [isDocViewerOpen, setIsDocViewerOpen] = useState(false);

  const {
    profile,
    addCredential,
    updateCredential,
    deleteCredential,
    uploadDocument,
  } = proHook;

  // Avisa antes de cerrar o recargar la página con cambios sin guardar.
  useEffect(() => {
    if (!isProfileDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isProfileDirty]);

  const selectTab = (tab: EditProfileTab) => {
    setVisitedTabs((prev) => new Set(prev).add(tab));
    setSearchParams(tab === 'perfil' ? {} : { tab }, { replace: true });
  };

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % EDIT_TABS.length;
    else if (event.key === 'ArrowLeft')
      next = (index - 1 + EDIT_TABS.length) % EDIT_TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = EDIT_TABS.length - 1;
    else return;
    event.preventDefault();
    selectTab(EDIT_TABS[next].id);
    document.getElementById(`edit-tab-${EDIT_TABS[next].id}`)?.focus();
  };

  const handleOpenCreateCredential = () => {
    setCredentialToEdit(null);
    setIsCredentialModalOpen(true);
  };

  const handleOpenEditCredential = (credential: Credential) => {
    setCredentialToEdit(credential);
    setIsCredentialModalOpen(true);
  };

  const handleCloseCredentialModal = () => {
    setIsCredentialModalOpen(false);
    setCredentialToEdit(null);
  };

  const handleSaveCredential = async (data: CreateCredentialRequest) => {
    if (credentialToEdit) {
      return await updateCredential(credentialToEdit.id, data);
    }
    return await addCredential(data);
  };

  const handleConfirmDeleteCredential = async () => {
    if (!credentialToDelete) {
      return;
    }

    const deleted = await deleteCredential(credentialToDelete.id);
    if (deleted) {
      setCredentialToDelete(null);
    }
  };

  const handleUploadDocument = async (credentialId: string, file: File) => {
    return await uploadDocument(credentialId, file);
  };

  const handleViewDocument = (credential: Credential) => {
    if (!profile) return;
    setViewingCredentialTitle(credential.title);
    setIsDocViewerOpen(true);
    docHook.fetchDocument(profile.id, credential.id);
  };

  const handleCloseDocViewer = () => {
    setIsDocViewerOpen(false);
    docHook.closeDocument();
  };

  return (
    <PageContainer variant="reading" className="space-y-6">
      <h1 className="sr-only">Editar perfil</h1>
      <div
        role="tablist"
        aria-label="Secciones de edición del perfil"
        className="flex border-b border-brand-line"
      >
        {EDIT_TABS.map((tab, index) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`edit-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`edit-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`relative flex-1 border-b-2 px-2 py-2.5 text-center text-sm font-semibold leading-tight transition focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-blue sm:flex-none sm:px-5 ${
                selected
                  ? 'border-brand-blue text-brand-blue'
                  : 'border-transparent text-brand-muted hover:text-brand-ink'
              }`}
            >
              {tab.label}
              {tab.id === 'perfil' && isProfileDirty && (
                <span
                  role="img"
                  aria-label="Cambios sin guardar"
                  title="Cambios sin guardar"
                  className="ml-1.5 inline-block h-2 w-2 rounded-full bg-brand-warning align-middle"
                />
              )}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="edit-panel-perfil"
        aria-labelledby="edit-tab-perfil"
        hidden={activeTab !== 'perfil'}
        tabIndex={0}
        className="space-y-8 focus:outline-none"
      >
        {/* Formulario principal de edición técnica */}
        <ProfessionalProfileEditForm
          hook={proHook}
          onCancel={() => navigate('/mi-perfil')}
          onDirtyChange={setIsProfileDirty}
        />

        {/* Certificaciones y matrículas en formato de tarjetas de texto */}
        <CredentialsEditList
          credentials={profile?.credentials ?? []}
          onAddCredentialClick={handleOpenCreateCredential}
          onEditCredentialClick={handleOpenEditCredential}
          onDeleteCredentialClick={(cred) => setCredentialToDelete(cred)}
          onUploadDocumentClick={(cred) => setCredentialForUpload(cred)}
          onViewDocumentClick={handleViewDocument}
          disabled={proHook.isSubmitting}
        />

        {/* Modal para crear o editar una certificación o matrícula */}
        <CredentialFormModal
          isOpen={isCredentialModalOpen}
          credential={credentialToEdit}
          onClose={handleCloseCredentialModal}
          onSubmit={handleSaveCredential}
          isSubmitting={proHook.isSubmitting}
        />

        {/* Confirmación de eliminación */}
        <CredentialDeleteDialog
          credential={credentialToDelete}
          isDeleting={proHook.isSubmitting}
          onCancel={() => setCredentialToDelete(null)}
          onConfirm={handleConfirmDeleteCredential}
        />

        {/* Modal para subir comprobante respaldatorio */}
        <DocumentUploadModal
          isOpen={Boolean(credentialForUpload)}
          credential={credentialForUpload}
          onClose={() => setCredentialForUpload(null)}
          onUpload={handleUploadDocument}
          isUploading={proHook.isSubmitting}
        />

        {/* Visor modal para visualizar comprobante descargado */}
        <DocumentViewerModal
          isOpen={isDocViewerOpen}
          title={viewingCredentialTitle}
          blobUrl={docHook.blobUrl}
          isLoading={docHook.isLoading}
          errorMessage={docHook.errorMessage}
          onClose={handleCloseDocViewer}
        />

        {/* Baja de cuenta al final de la página */}
        <DeleteAccountSection />
      </div>

      {visitedTabs.has('cuenta-bancaria') && (
        <div
          role="tabpanel"
          id="edit-panel-cuenta-bancaria"
          aria-labelledby="edit-tab-cuenta-bancaria"
          hidden={activeTab !== 'cuenta-bancaria'}
          tabIndex={0}
          className="focus:outline-none"
        >
          <BankAccountPanel />
        </div>
      )}

      {visitedTabs.has('disponibilidad') && (
        <div
          role="tabpanel"
          id="edit-panel-disponibilidad"
          aria-labelledby="edit-tab-disponibilidad"
          hidden={activeTab !== 'disponibilidad'}
          tabIndex={0}
          className="focus:outline-none"
        >
          <AvailabilityPanel />
        </div>
      )}
    </PageContainer>
  );
}

export function EditProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (user?.role === undefined) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-brand-ink">
          Para ver tu perfil necesitamos que vuelvas a iniciar sesión
        </h2>
        <p className="mb-6 text-sm text-brand-muted">
          Para acceder a esta sección se requiere actualizar los datos de tu
          sesión activa.
        </p>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="w-full rounded-lg bg-brand-blue px-4 py-2.5 font-bold text-white transition-colors hover:bg-brand-blue-dark"
        >
          Iniciar sesión
        </button>
      </div>
    );
  }

  if (user.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  if (user.role === 'CLIENT') {
    return <EditClientProfileView />;
  }

  return <EditProfessionalProfileView />;
}

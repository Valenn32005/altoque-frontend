import { lazy } from 'react';

// Code-splitting por módulo: solo la portada y el login viajan en el paquete inicial;
// el resto de las pantallas se descargan al visitarlas.
export const PlansPage = lazy(() =>
  import('../pages/PlansPage').then((module) => ({ default: module.PlansPage }))
);
export const ProfessionalMetricsPage = lazy(() =>
  import('../pages/ProfessionalMetricsPage').then((module) => ({
    default: module.ProfessionalMetricsPage,
  }))
);
export const ChatPage = lazy(() =>
  import('../pages/ChatPage').then((module) => ({ default: module.ChatPage }))
);
export const NewSolicitudPage = lazy(() =>
  import('../pages/NewSolicitudPage').then((module) => ({
    default: module.NewSolicitudPage,
  }))
);
export const NewUrgentSolicitudPage = lazy(() =>
  import('../pages/NewUrgentSolicitudPage').then((module) => ({
    default: module.NewUrgentSolicitudPage,
  })),
);
export const EditSolicitudPage = lazy(() =>
  import('../pages/EditSolicitudPage').then((module) => ({
    default: module.EditSolicitudPage,
  }))
);
export const SolicitudesIndexPage = lazy(() =>
  import('../pages/SolicitudesIndexPage').then((module) => ({
    default: module.SolicitudesIndexPage,
  }))
);
export const SolicitudDetailRouterPage = lazy(() =>
  import('../pages/SolicitudDetailRouterPage').then((module) => ({
    default: module.SolicitudDetailRouterPage,
  }))
);
export const ClientQuotationsPage = lazy(() =>
  import('../pages/ClientQuotationsPage').then((module) => ({
    default: module.ClientQuotationsPage,
  }))
);
export const ClientCheckoutPage = lazy(() =>
  import('../pages/ClientCheckoutPage').then((module) => ({
    default: module.ClientCheckoutPage,
  }))
);
export const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage,
  }))
);
export const AdminReportsPage = lazy(() =>
  import('../pages/admin/AdminReportsPage').then((module) => ({
    default: module.AdminReportsPage,
  }))
);
export const SubscriptionCheckoutPage = lazy(() =>
  import('../pages/SubscriptionCheckoutPage').then((module) => ({
    default: module.SubscriptionCheckoutPage,
  })),
);
export const AdminIdentityVerificationsPage = lazy(() =>
  import('../pages/admin/AdminIdentityVerificationsPage').then((module) => ({
    default: module.AdminIdentityVerificationsPage,
  })),
);
export const AdminIdentityVerificationDetailPage = lazy(() =>
  import('../pages/admin/AdminIdentityVerificationDetailPage').then((module) => ({
    default: module.AdminIdentityVerificationDetailPage,
  })),
);
export const AdminDisputesPage = lazy(() =>
  import('../pages/admin/AdminDisputesPage').then((module) => ({
    default: module.AdminDisputesPage,
  })),
);
export const AdminDisputeDetailPage = lazy(() =>
  import('../pages/admin/AdminDisputeDetailPage').then((module) => ({
    default: module.AdminDisputeDetailPage,
  })),
);
export const AdminBugReportsPage = lazy(() =>
  import('../pages/admin/AdminBugReportsPage').then((module) => ({
    default: module.AdminBugReportsPage,
  }))
);
export const AdminSettingsPage = lazy(() =>
  import('../pages/admin/AdminSettingsPage').then((module) => ({
    default: module.AdminSettingsPage,
  }))
);
export const ClientInitiateClaimPage = lazy(() =>
  import('../pages/ClientInitiateClaimPage').then((module) => ({
    default: module.ClientInitiateClaimPage,
  }))
);
export const ClientDisputeDetailPage = lazy(() =>
  import('../pages/ClientDisputeDetailPage').then((module) => ({
    default: module.ClientDisputeDetailPage,
  }))
);
export const ProfessionalDisputeNotificationPage = lazy(() =>
  import('../pages/disputes/ProfessionalDisputeNotificationPage').then((module) => ({
    default: module.ProfessionalDisputeNotificationPage,
  }))
);
export const ProfessionalSubmitEvidencePage = lazy(() =>
  import('../pages/disputes/ProfessionalSubmitEvidencePage').then((module) => ({
    default: module.ProfessionalSubmitEvidencePage,
  }))
);
export const ProfessionalDisputeSubmittedPage = lazy(() =>
  import('../pages/disputes/ProfessionalDisputeSubmittedPage').then((module) => ({
    default: module.ProfessionalDisputeSubmittedPage,
  }))
);
export const AdminReportDetailPage = lazy(() =>
  import('../pages/admin/AdminReportDetailPage').then((module) => ({
    default: module.AdminReportDetailPage,
  }))
);
export const AdminUserReportsPage = lazy(() =>
  import('../pages/admin/AdminUserReportsPage').then((module) => ({
    default: module.AdminUserReportsPage,
  }))
);

export const MyProfilePage = lazy(() =>
  import('../pages/MyProfilePage').then((module) => ({ default: module.MyProfilePage })),
);
export const EditProfilePage = lazy(() =>
  import('../pages/EditProfilePage').then((module) => ({ default: module.EditProfilePage })),
);
export const ClientProfilePage = lazy(() =>
  import('../pages/ClientProfilePage').then((module) => ({ default: module.ClientProfilePage })),
);
export const ProfessionalProfilePage = lazy(() =>
  import('../pages/ProfessionalProfilePage').then((module) => ({ default: module.ProfessionalProfilePage })),
);
export const ClientPaymentsPage = lazy(() =>
  import('../pages/ClientPaymentsPage').then((module) => ({ default: module.ClientPaymentsPage })),
);
export const ClientPaymentDetailPage = lazy(() =>
  import('../pages/ClientPaymentDetailPage').then((module) => ({ default: module.ClientPaymentDetailPage })),
);
export const ProfessionalSettlementsPage = lazy(() =>
  import('../pages/ProfessionalSettlementsPage').then((module) => ({ default: module.ProfessionalSettlementsPage })),
);
export const ProfessionalWorkHistoryPage = lazy(() =>
  import('../pages/ProfessionalWorkHistoryPage').then((module) => ({ default: module.ProfessionalWorkHistoryPage })),
);
export const ClientWorkHistoryPage = lazy(() =>
  import('../pages/ClientWorkHistoryPage').then((module) => ({ default: module.ClientWorkHistoryPage })),
);
export const WorkSettlementDetailPage = lazy(() =>
  import('../pages/WorkSettlementDetailPage').then((module) => ({ default: module.WorkSettlementDetailPage })),
);
export const IdentityVerificationPage = lazy(() =>
  import('../pages/IdentityVerificationPage').then((module) => ({
    default: module.IdentityVerificationPage,
  })),
);
export const MyPortfolioPage = lazy(() =>
  import('../pages/MyPortfolioPage').then((module) => ({ default: module.MyPortfolioPage })),
);

export const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((module) => ({ default: module.DashboardPage })),
);
export const SearchPage = lazy(() =>
  import('../pages/SearchPage').then((module) => ({ default: module.SearchPage })),
);
export const ProfessionalQuotationsPage = lazy(() =>
  import('../pages/ProfessionalQuotationsPage').then((module) => ({ default: module.ProfessionalQuotationsPage })),
);
export const ProfessionalActiveJobsPage = lazy(() =>
  import('../pages/ProfessionalActiveJobsPage').then((module) => ({ default: module.ProfessionalActiveJobsPage })),
);
export const NotificationsPage = lazy(() =>
  import('../pages/NotificationsPage').then((module) => ({ default: module.NotificationsPage })),
);
export const ClientRegisterPage = lazy(() =>
  import('../pages/ClientRegisterPage').then((module) => ({ default: module.ClientRegisterPage })),
);
export const ProfessionalRegisterPage = lazy(() =>
  import('../pages/ProfessionalRegisterPage').then((module) => ({ default: module.ProfessionalRegisterPage })),
);
export const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((module) => ({ default: module.RegisterPage })),
);
export const ForgotPasswordPage = lazy(() =>
  import('../pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })),
);
export const ResetPasswordPage = lazy(() =>
  import('../pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })),
);
export const VerifyAccountPage = lazy(() =>
  import('../pages/VerifyAccountPage').then((module) => ({ default: module.VerifyAccountPage })),
);
export const MyFavoritesPage = lazy(() =>
  import('../pages/MyFavoritesPage').then((module) => ({ default: module.MyFavoritesPage })),
);
export const TermsAndConditionsPage = lazy(() =>
  import('../pages/TermsAndConditionsPage').then((module) => ({ default: module.TermsAndConditionsPage })),
);

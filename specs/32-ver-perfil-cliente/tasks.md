# Implementation Tasks: US 32 - Ver Perfil del Cliente (Frontend)

**Feature**: `32-ver-perfil-cliente` | **Branch**: `feature/us-32-ver-perfil-cliente` | **Date**: 2026-10-19  

## Phase 1: Data Contracts & Infrastructure
- [x] T001 Define TypeScript DTO interfaces `ClientReview`, `ClientProfile`, `ApiErrorResponse`, and `ClientProfileUIState` in `src/types/clientProfile.ts`
- [x] T002 Enhance `src/services/apiClient.ts` to attach `Authorization: Bearer <token>` from storage or configuration when available

## Phase 2: Service & Custom Hook Layer
- [x] T003 Implement `clientProfileService.getClientProfile(clientId, token?)` in `src/services/clientProfile.ts`
- [x] T004 Create unit tests for `clientProfileService` in `src/services/clientProfile.test.ts`
- [x] T005 Implement `useClientProfile` custom hook in `src/hooks/useClientProfile.ts` handling loading, data, distinct error messages (400, 401, 403, 404, network error), and retry
- [x] T006 Create unit tests for `useClientProfile` in `src/hooks/useClientProfile.test.ts`

## Phase 3: Visual Components
- [x] T007 Implement `ClientProfileHeader` (name, avatar with fallback/initials, zone, memberSince) in `src/components/profile/ClientProfileHeader.tsx`
- [x] T008 Implement `ClientRatingSummary` (star display, average rating, review count, empty state) in `src/components/profile/ClientRatingSummary.tsx`
- [x] T009 Implement `ClientActivityMetrics` (requests count, completed hirings) in `src/components/profile/ClientActivityMetrics.tsx`
- [x] T010 Implement `ClientReviewsList` (professional visibility note, list of reviews, empty state) in `src/components/profile/ClientReviewsList.tsx`
- [x] T011 Implement `ClientProfileErrorState` (distinct message per error code: 400, 401, 403, 404, network error, retry action) in `src/components/profile/ClientProfileErrorState.tsx`
- [x] T012 Implement `ClientProfileLoadingSkeleton` in `src/components/profile/ClientProfileLoadingSkeleton.tsx`
- [x] T013 Implement `ClientProfileCard` in `src/components/profile/ClientProfileCard.tsx` assembling the sections

## Phase 4: Page & Routing
- [x] T014 Implement `ClientProfilePage` in `src/pages/ClientProfilePage.tsx`
- [x] T015 Setup routing in `src/App.tsx` and document pending integration access points from Solicitud and Chat
- [x] T016 Create integration and component tests for `ClientProfilePage` and `App` in `src/pages/ClientProfilePage.test.tsx` and `src/App.test.tsx`

## Phase 5: Verification & Polish
- [x] T017 Run full test suite (`npm test`), typecheck (`npm run typecheck`), and linter (`npm run lint`)
- [x] T018 Document pending access links from Solicitud and Chat in `docs/` and `README.md`

// Main entry point for shared logic
// Exports all shared utilities, hooks, and API client

// API Client
export { default as apiClient, ApiClient } from './api/client';

// Hooks
export { useAuth, AuthProvider } from './hooks/useAuth';
export {
  useGigs,
  useGig,
  useCreateGig,
  useUpdateGig,
  useDeleteGig,
  useGigApplications,
  useApplyToGig
} from './hooks/useGigs';
export {
  useConversations,
  useConversation,
  useSendMessage,
  useRealTimeMessages
} from './hooks/useMessages';

// Utils
export * from './utils/validators';
export * from './utils/helpers';

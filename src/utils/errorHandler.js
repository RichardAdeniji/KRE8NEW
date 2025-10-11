import React from 'react';
import { useNavigate } from 'react-router-dom';
import ErrorPage from '../pages/ErrorPage';

/**
 * Utility function to navigate to error page with error information
 * @param {Object} error - Error object or error message
 * @param {Function} navigate - React Router navigate function
 */
export const navigateToError = (error, navigate) => {
  const errorMessage = error?.message || error?.response?.data?.message || error?.toString() || 'An unexpected error occurred';

  navigate('/error', {
    state: {
      error: errorMessage
    }
  });
};

/**
 * Hook to easily navigate to error page
 * @returns {Function} Function to navigate to error page with error info
 */
export const useErrorNavigation = () => {
  const navigate = useNavigate();

  return (error) => navigateToError(error, navigate);
};

/**
 * Error boundary component for catching React errors
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorPage error={this.state.error?.message || 'Something went wrong'} />
      );
    }

    return this.props.children;
  }
}

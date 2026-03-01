import { useState, useEffect } from 'react';
import apiClient from '../api/client';

export const useGigs = (filters = {}) => {
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchGigs = async (params = {}) => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiClient.getGigs({ ...filters, ...params });
      setGigs(data.gigs || data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGigs();
  }, [JSON.stringify(filters)]);

  return {
    gigs,
    loading,
    error,
    refetch: fetchGigs,
    setGigs
  };
};

export const useGig = (id) => {
  const [gig, setGig] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchGig = async () => {
    if (!id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiClient.getGig(id);
      setGig(data.gig || data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGig();
  }, [id]);

  return {
    gig,
    loading,
    error,
    refetch: fetchGig,
    setGig
  };
};

export const useCreateGig = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createGig = async (gigData) => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiClient.createGig(gigData);
      return { success: true, gig: data.gig || data };
    } catch (error) {
      setError(error.message);
      return { success: false, message: error.message };
    } finally {
      setLoading(false);
    }
  };

  return {
    createGig,
    loading,
    error
  };
};

export const useUpdateGig = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const updateGig = async (id, updates) => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiClient.updateGig(id, updates);
      return { success: true, gig: data.gig || data };
    } catch (error) {
      setError(error.message);
      return { success: false, message: error.message };
    } finally {
      setLoading(false);
    }
  };

  return {
    updateGig,
    loading,
    error
  };
};

export const useDeleteGig = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const deleteGig = async (id) => {
    setLoading(true);
    setError(null);
    
    try {
      await apiClient.deleteGig(id);
      return { success: true };
    } catch (error) {
      setError(error.message);
      return { success: false, message: error.message };
    } finally {
      setLoading(false);
    }
  };

  return {
    deleteGig,
    loading,
    error
  };
};

export const useGigApplications = (gigId) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchApplications = async () => {
    if (!gigId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiClient.getGigApplications(gigId);
      setApplications(data.applications || data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [gigId]);

  const updateApplicationStatus = async (applicationId, status) => {
    try {
      const data = await apiClient.updateApplicationStatus(gigId, applicationId, status);
      
      // Update local state
      setApplications(prev => 
        prev.map(app => 
          app.id === applicationId ? { ...app, status } : app
        )
      );
      
      return { success: true, application: data.application || data };
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  return {
    applications,
    loading,
    error,
    refetch: fetchApplications,
    updateApplicationStatus
  };
};

export const useApplyToGig = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const applyToGig = async (gigId, applicationData) => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiClient.applyToGig(gigId, applicationData);
      return { success: true, application: data.application || data };
    } catch (error) {
      setError(error.message);
      return { success: false, message: error.message };
    } finally {
      setLoading(false);
    }
  };

  return {
    applyToGig,
    loading,
    error
  };
};

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Create a new gig
const createGig = async (gigData) => {
  try {
    const data = {
    title: gigData.title,
    description: gigData.description,
    category: gigData.category,
    price: gigData.price,
    deliveryTime: gigData.deliveryTime || 7, // Default to 7 days if not provided
    requirements: gigData.requirements,
    skills: gigData.skills || null,
    priceRange: gigData.priceRange || null,
    negotiable: !!gigData.negotiable,
    location: gigData.location || null,
    workArrangement: gigData.workArrangement || null,
    status: 'active', // active, paused, completed
    companyName: gigData.companyName || null,
    modeOfApplication: gigData.modeOfApplication || null,
  };

    if (gigData.userId) {
      data.createdBy = {
        connect: { id: gigData.userId }
      };
      data.isGuest = false;
    } else {
      data.isGuest = true;
      data.guestName = gigData.guestName;
      data.guestEmail = gigData.guestEmail;
      data.guestPhone = gigData.guestPhone;
    }

    const gig = await prisma.gig.create({
      data
    });
    return { success: true, gig };
  } catch (error) {
    console.error('Error creating gig:', error);
    return { success: false, error: error.message };
  }
};

// Get gig by ID
const getGigById = async (id) => {
  try {
    const gig = await prisma.gig.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        price: true,
        deliveryTime: true,
        requirements: true,
        skills: true,
        negotiable: true,
        location: true,
        workArrangement: true,
        status: true,
        isGuest: true,
        guestName: true,
        guestEmail: true,
        guestPhone: true,
        companyName: true,
        modeOfApplication: true,
        createdAt: true,
        createdById: true, // Required for ownership checks (applications, edit, delete)
        createdBy: {
          select: {
            id: true,
            fullName: true,
            username: true,
            userType: true,
            location: true,
            bio: true,
            createdAt: true
          }
        }
      }
    });
    return { success: true, gig };
  } catch (error) {
    console.error('Error fetching gig:', error);
    return { success: false, error: error.message };
  }
};

// Get gigs by user ID (with applications count)
const getGigsByUserId = async (userId) => {
  try {
    const gigs = await prisma.gig.findMany({
      where: { createdById: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { applications: true }
        }
      }
    });
    return { success: true, gigs };
  } catch (error) {
    console.error('Error fetching user gigs:', error);
    return { success: false, error: error.message };
  }
};

// Get all active gigs with pagination and filters
const getAllGigs = async (page = 1, limit = 10, filters = {}) => {
  try {
    const skip = (page - 1) * limit;

    // Build where clause
    const where = { status: 'active' };

    // Search filter (title or description)
    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } }
      ];
    }

    // Category filter
    if (filters.category && filters.category !== 'All Categories') {
      where.category = filters.category;
    }

    // Location filter
    if (filters.location && filters.location !== 'All Locations') {
      where.OR = [
        ...(where.OR || []),
        { location: { contains: filters.location, mode: 'insensitive' } },
        { 
          createdBy: {
            location: { contains: filters.location, mode: 'insensitive' }
          }
        }
      ];
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.price = {};
      if (filters.minPrice !== undefined) {
        where.price.gte = parseFloat(filters.minPrice);
      }
      if (filters.maxPrice !== undefined) {
        where.price.lte = parseFloat(filters.maxPrice);
      }
    }

    const [gigs, total] = await Promise.all([
      prisma.gig.findMany({
        where,
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          price: true,
          deliveryTime: true,
          negotiable: true,
          location: true,
          status: true,
          isGuest: true,
          guestName: true,
          guestEmail: true,
          guestPhone: true,
          companyName: true,
          modeOfApplication: true,
          createdAt: true,
          createdBy: {
            select: {
              id: true,
              fullName: true,
              username: true,
              userType: true,
              location: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.gig.count({ where })
    ]);

    return {
      success: true,
      gigs,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    };
  } catch (error) {
    console.error('Error fetching gigs:', error);
    return { success: false, error: error.message };
  }
};

// Update a gig
const updateGig = async (gigId, updateData) => {
  try {
    const updatedGig = await prisma.gig.update({
      where: { id: gigId },
      data: updateData
    });
    return { success: true, gig: updatedGig };
  } catch (error) {
    console.error('Error updating gig:', error);
    return { success: false, error: error.message };
  }
};

// Delete a gig
const deleteGig = async (gigId) => {
  try {
    await prisma.gig.delete({
      where: { id: gigId }
    });
    return { success: true };
  } catch (error) {
    console.error('Error deleting gig:', error);
    return { success: false, error: error.message };
  }
};

// Create a gig application
const createGigApplication = async (applicationData) => {
  try {
    const application = await prisma.gigApplication.create({
      data: {
        gigId: applicationData.gigId,
        applicantId: applicationData.applicantId,
        message: applicationData.message,
        proposedRate: applicationData.proposedRate,
        proposedDeliveryTime: applicationData.proposedDeliveryTime,
        portfolioLink: applicationData.portfolioLink,
        status: applicationData.status || 'pending'
      },
      include: {
        gig: {
          select: {
            id: true,
            title: true,
            createdById: true,
            companyName: true,
            createdBy: {
              select: {
                id: true,
                fullName: true,
                company: {
                  select: {
                    companyName: true
                  }
                }
              }
            }
          }
        },
        applicant: {
          select: {
            id: true,
            fullName: true,
            username: true,
            userType: true,
            profilePicture: true
          }
        }
      }
    });
    return { success: true, application };
  } catch (error) {
    console.error('Error creating gig application:', error);
    return { success: false, error: error.message };
  }
};

// Get applications for a specific gig
const getGigApplications = async (gigId) => {
  try {
    const applications = await prisma.gigApplication.findMany({
      where: { gigId },
      include: {
        gig: {
          select: {
            id: true,
            title: true,
            createdById: true,
            companyName: true,
            createdBy: {
              select: {
                id: true,
                fullName: true,
                company: {
                  select: {
                    companyName: true
                  }
                }
              }
            }
          }
        },
        applicant: {
          select: {
            id: true,
            fullName: true,
            username: true,
            userType: true,
            email: true,
            phoneNumber: true,
            location: true,
            bio: true,
            primarySkill: true,
            secondarySkill: true,
            additionalSkills: true,
            portfolio: true,
            portfolioLinks: true,
            profilePicture: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return { success: true, applications };
  } catch (error) {
    console.error('Error fetching gig applications:', error);
    return { success: false, error: error.message };
  }
};

// Get applications for a specific user
const getUserApplications = async (userId) => {
  try {
    const applications = await prisma.gigApplication.findMany({
      where: { applicantId: userId },
      include: {
        gig: {
          select: {
            id: true,
            title: true,
            category: true,
            price: true,
            status: true,
            createdBy: {
              select: {
                id: true,
                fullName: true,
                username: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return { success: true, applications };
  } catch (error) {
    console.error('Error fetching user applications:', error);
    return { success: false, error: error.message };
  }
};

// Update application status
const updateApplicationStatus = async (applicationId, status) => {
  try {
    const updatedApplication = await prisma.gigApplication.update({
      where: { id: applicationId },
      data: { status },
      include: {
        gig: {
          select: {
            id: true,
            title: true,
            createdById: true,
            companyName: true,
            createdBy: {
              select: {
                id: true,
                fullName: true,
                company: {
                  select: {
                    companyName: true
                  }
                }
              }
            }
          }
        },
        applicant: {
          select: {
            id: true,
            fullName: true,
            username: true,
            userType: true,
            profilePicture: true
          }
        }
      }
    });
    return { success: true, application: updatedApplication };
  } catch (error) {
    console.error('Error updating application status:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  createGig,
  getGigById,
  getGigsByUserId,
  getAllGigs,
  updateGig,
  deleteGig,
  createGigApplication,
  getGigApplications,
  getUserApplications,
  updateApplicationStatus
};

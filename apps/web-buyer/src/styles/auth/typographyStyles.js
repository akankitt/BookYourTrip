// Typography styles for consistent text styling
export const typographyStyles = {
  heading: {
    color: '#1976d2',
    fontSize: { xs: '1.8rem', md: '2.2rem' },
    fontWeight: 600,
    mb: { xs: 1, md: 1.5 },
    textAlign: 'center',
  },
  subheading: {
    color: '#666',
    fontSize: { xs: '0.95rem', md: '1.1rem' },
    mb: { xs: 3, md: 4 },
    textAlign: 'center',
    lineHeight: 1.5,
  },
  brandHeading: {
    fontWeight: 700,
    mb: { xs: 2, md: 3 },
    fontSize: { xs: '2.2rem', md: '3rem', lg: '3.5rem' },
    lineHeight: 1.2,
    color: 'white',
  },
  brandSubheading: {
    color: 'rgba(255, 255, 255, 0.9)',
    mb: { xs: 3, md: 4 },
    fontSize: { xs: '1rem', md: '1.1rem', lg: '1.2rem' },
    lineHeight: 1.6,
    maxWidth: { xs: '100%', md: '500px' },
  },
  featureText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: { xs: '0.95rem', md: '1rem' },
  },
  caption: {
    color: '#999',
    fontSize: { xs: '0.85rem', md: '0.9rem' },
    textAlign: 'center',
    mt: { xs: 2, md: 3 },
  },
};

// Typography styles for auth pages
export const authTypographyStyles = {
  pageTitle: {
    variant: 'h4',
    align: 'center',
    gutterBottom: true,
    fontWeight: '600',
    sx: { 
      fontSize: { xs: '1.8rem', md: '2.2rem' },
      mb: { xs: 1, md: 1.5 },
      color: '#1976d2',
    },
  },
  pageSubtitle: {
    variant: 'body2',
    align: 'center',
    color: 'text.secondary',
    sx: { 
      mb: { xs: 3, md: 4 }, 
      fontSize: { xs: '0.95rem', md: '1.1rem' },
      lineHeight: 1.5,
    },
  },
  navigationText: {
    variant: 'body2',
    align: 'center',
    color: 'text.secondary',
    sx: { 
      fontSize: { xs: '0.85rem', md: '0.9rem' },
      mt: { xs: 2, md: 3 },
    },
  },
  dividerText: {
    variant: 'body2',
    color: 'text.secondary',
    sx: { fontSize: { xs: '0.875rem', md: '1rem' } },
  },
  checkboxLabel: {
    variant: 'body2',
    sx: { fontSize: { xs: '0.875rem', md: '1rem' } },
  },
};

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

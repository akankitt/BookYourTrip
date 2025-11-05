// Marketing content styles for auth pages
export const marketingTypographyStyles = {
  mainHeading: {
    fontWeight: 700,
    mb: { xs: 2, md: 3 },
    fontSize: { xs: '2.2rem', md: '3rem', lg: '3.5rem' },
    lineHeight: 1.2,
    color: 'hsl(218, 81%, 95%)',
  },
  brandText: {
    display: 'block',
    color: 'hsl(218, 81%, 75%)',
  },
  subtitle: {
    color: 'hsl(218, 81%, 85%)',
    mb: { xs: 4, md: 5 },
    fontSize: { xs: '1rem', md: '1.1rem', lg: '1.2rem' },
    lineHeight: 1.6,
    maxWidth: { xs: '100%', md: '500px', lg: '600px' },
  },
  featureText: {
    color: 'hsl(218, 81%, 85%)',
    fontSize: { xs: '0.95rem', md: '1.05rem' },
  },
  trustText: {
    color: 'hsl(218, 81%, 85%)',
    fontSize: { xs: '0.95rem', md: '1.05rem' },
  },
};

export const featureListStyles = {
  container: {
    spacing: { xs: 2.5, md: 3 },
    mb: { xs: 4, md: 5 },
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: { xs: 1.5, md: 2 },
  },
  icon: {
    color: 'hsl(218, 81%, 85%)',
    fontSize: { xs: 24, md: 28 },
  },
};

export const testimonialStyles = {
  container: {
    p: 3,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    border: '1px solid rgba(255,255,255,0.2)',
    maxWidth: '500px',
  },
  quote: {
    color: 'hsl(218, 81%, 85%)',
    fontStyle: 'italic',
    mb: 1,
  },
  author: {
    color: 'hsl(218, 81%, 95%)',
    fontWeight: 'bold',
  },
};

export const trustBadgeStyles = {
  display: 'flex',
  alignItems: 'center',
  gap: 2,
  trainIcon: {
    fontSize: 40,
    color: 'hsl(218, 81%, 75%)',
  },
};

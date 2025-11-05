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
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255,255,255,0.2)',
    mb: 4,
  },
  text: {
    color: 'hsl(218, 81%, 90%)',
    fontStyle: 'italic',
    mb: 2,
    fontSize: '1rem',
  },
  author: {
    color: 'hsl(218, 81%, 80%)',
    fontSize: '0.9rem',
    fontWeight: 500,
  },
};

export const trustSignalsStyles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    mt: 4,
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: 1.5,
  },
  icon: {
    color: 'hsl(122, 39%, 75%)',
    fontSize: 20,
  },
  text: {
    color: 'hsl(218, 81%, 85%)',
    fontSize: '0.95rem',
  },
};

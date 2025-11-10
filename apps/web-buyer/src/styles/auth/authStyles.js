// Auth component common styles
export const authContainerStyles = {
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  position: 'relative',
  overflow: 'auto !important',
  display: 'flex',
  alignItems: 'flex-start',
  py: { xs: 3, md: 4 },
};

export const decorativeShapeStyles = {
  circle: {
    position: 'absolute',
    top: { xs: '-50px', md: '-100px' },
    right: { xs: '-50px', md: '-100px' },
    width: { xs: '150px', md: '300px' },
    height: { xs: '150px', md: '300px' },
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.1)',
    boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
    display: { xs: 'none', sm: 'block' },
  },
  square: {
    position: 'absolute',
    bottom: { xs: '-75px', md: '-150px' },
    left: { xs: '-75px', md: '-150px' },
    width: { xs: '200px', md: '400px' },
    height: { xs: '200px', md: '400px' },
    borderRadius: { xs: '15px', md: '30px' },
    background: 'rgba(255, 255, 255, 0.05)',
    boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
    transform: 'rotate(45deg)',
    display: { xs: 'none', sm: 'block' },
  },
};

export const authGridStyles = {
  container: {
    spacing: 0,
    minHeight: 'auto',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  leftColumn: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'flex-start',
    textAlign: 'left',
    px: { xs: 4, md: 6, lg: 8 },
    py: { xs: 4, md: 6 },
    color: 'white',
    minHeight: 'auto',
  },
  rightColumn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    px: { xs: 3, md: 4, lg: 6 },
    py: { xs: 4, md: 6 },
    position: 'relative',
    minHeight: 'auto',
  },
};

export const authCardStyles = {
  width: '100%',
  maxWidth: { xs: '100%', sm: '500px', md: '550px', lg: '600px' },
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  borderRadius: { xs: 3, md: 4 },
  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
  mx: 'auto',
};

export const authCardContentStyles = {
  p: { xs: 4, md: 5, lg: 6 },
};

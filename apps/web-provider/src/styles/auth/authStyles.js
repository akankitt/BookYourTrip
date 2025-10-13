// Auth component common styles
export const authContainerStyles = {
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  position: 'relative',
  overflow: 'auto',
  display: 'flex',
  alignItems: { xs: 'flex-start', md: 'center' },
  py: { xs: 2, md: 4 },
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
    minHeight: { xs: 'auto', md: '100vh' },
    alignItems: { xs: 'flex-start', md: 'center' },
  },
  leftColumn: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: { xs: 'flex-start', md: 'center' },
    alignItems: 'flex-start',
    textAlign: 'left',
    px: { xs: 3, md: 8 },
    py: { xs: 3, md: 4 },
    color: 'white',
    minHeight: { xs: 'auto', md: '100vh' },
  },
  rightColumn: {
    display: 'flex',
    alignItems: { xs: 'flex-start', md: 'center' },
    justifyContent: 'center',
    px: { xs: 2, md: 8 },
    py: { xs: 2, md: 4 },
    position: 'relative',
    minHeight: { xs: 'auto', md: '100vh' },
  },
};

export const authCardStyles = {
  width: '100%',
  maxWidth: { xs: '100%', sm: '480px' },
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  borderRadius: { xs: 2, md: 4 },
  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
  mx: { xs: 0, sm: 'auto' },
};

export const authCardContentStyles = {
  p: { xs: 3, md: 5 },
};

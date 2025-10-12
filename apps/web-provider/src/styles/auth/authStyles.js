// Auth component common styles
export const authContainerStyles = {
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  position: 'relative',
  overflow: 'auto',
  display: 'flex',
  alignItems: 'center',
  py: 4,
};

export const decorativeShapeStyles = {
  circle: {
    position: 'absolute',
    top: '-100px',
    right: '-100px',
    width: '300px',
    height: '300px',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.1)',
    boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
  },
  square: {
    position: 'absolute',
    bottom: '-150px',
    left: '-150px',
    width: '400px',
    height: '400px',
    borderRadius: '30px',
    background: 'rgba(255, 255, 255, 0.05)',
    boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
    transform: 'rotate(45deg)',
  },
};

export const authGridStyles = {
  container: {
    spacing: 0,
  },
  leftColumn: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'flex-start',
    textAlign: 'left',
    px: { xs: 3, md: 8 },
    py: { xs: 4, md: 0 },
    color: 'white',
  },
  rightColumn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: { xs: 'center', md: 'flex-end' },
    px: { xs: 2, md: 8 },
    py: { xs: 4, md: 0 },
    position: 'relative',
  },
};

export const authCardStyles = {
  width: '100%',
  maxWidth: '480px',
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  borderRadius: 4,
  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
};

export const authCardContentStyles = {
  p: 5,
};

import React from 'react';
import { Box, Typography } from '@mui/material';
import { Train } from '@mui/icons-material';

const Logo = ({ 
  variant = 'default', // 'default', 'withText', 'minimal'
  size = 'medium', // 'small', 'medium', 'large'
  color = 'primary' // 'primary', 'white', 'inherit'
}) => {
  const getSizeProps = () => {
    switch (size) {
      case 'small':
        return { iconSize: 24, fontSize: 'body1' };
      case 'large':
        return { iconSize: 48, fontSize: 'h4' };
      default:
        return { iconSize: 32, fontSize: 'h6' };
    }
  };

  const { iconSize, fontSize } = getSizeProps();

  const getColorProps = () => {
    switch (color) {
      case 'white':
        return { color: '#ffffff' };
      case 'inherit':
        return { color: 'inherit' };
      default:
        return { color: 'primary.main' };
    }
  };

  const colorProps = getColorProps();

  return (
    <Box 
      display="flex" 
      alignItems="center" 
      gap={variant === 'minimal' ? 0 : 1}
      sx={{ cursor: 'pointer' }}
    >
      {/* Using Train icon as placeholder - you can replace with actual logo */}
      <Train 
        sx={{ 
          fontSize: iconSize, 
          ...colorProps,
          fontWeight: 'bold'
        }} 
      />
      
      {variant !== 'minimal' && (
        <Typography 
          variant={fontSize} 
          component="span"
          fontWeight="bold"
          sx={colorProps}
          noWrap
        >
          {variant === 'withText' ? 'BookYourTrip' : 'TP'}
        </Typography>
      )}
    </Box>
  );
};

export default Logo;

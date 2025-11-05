import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  Container,
  useTheme,
} from '@mui/material';
import {
  Search,
  SmartToy,
  BookOnline,
  Person,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const { user } = useAuth();

  const dashboardCards = [
    {
      to: '/search',
      icon: <Search sx={{ fontSize: 40 }} />,
      title: 'Search & Book',
      description: 'Find and book train tickets for your journey',
      color: '#1976d2',
      gradient: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
    },
    {
      to: '/agent',
      icon: <SmartToy sx={{ fontSize: 40 }} />,
      title: 'AI Assistant',
      description: 'Get personalized help with your travel plans',
      color: '#9c27b0',
      gradient: 'linear-gradient(135deg, #9c27b0 0%, #ba68c8 100%)',
    },
    {
      to: '/bookings',
      icon: <BookOnline sx={{ fontSize: 40 }} />,
      title: 'My Bookings',
      description: 'View and manage your train reservations',
      color: '#2e7d32',
      gradient: 'linear-gradient(135deg, #2e7d32 0%, #66bb6a 100%)',
    },
    {
      to: '/profile',
      icon: <Person sx={{ fontSize: 40 }} />,
      title: 'Profile',
      description: 'Update your account settings and preferences',
      color: '#ed6c02',
      gradient: 'linear-gradient(135deg, #ed6c02 0%, #ff9800 100%)',
    },
  ];

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 4 } }}>
      {/* Welcome Section */}
      <Box sx={{ mb: { xs: 4, md: 6 }, textAlign: 'center' }}>
        <Typography 
          variant="h3" 
          component="h1" 
          sx={{ 
            fontWeight: 700,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            mb: 2,
            fontSize: { xs: '2rem', md: '3rem' },
          }}
        >
          Welcome back, {user?.name || 'User'}!
        </Typography>
        <Typography 
          variant="h6" 
          sx={{ 
            maxWidth: 600, 
            mx: 'auto',
            lineHeight: 1.6,
            fontSize: { xs: '1rem', md: '1.25rem' },
            px: { xs: 2, md: 0 },
            background: 'linear-gradient(135deg, #64b5f6 0%, #42a5f5 50%, #1e88e5 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontWeight: 500,
          }}
        >
          Your journey starts here. Choose what you'd like to do today.
        </Typography>
      </Box>

      {/* Dashboard Cards */}
      <Grid 
        container 
        spacing={{ xs: 3, md: 4 }} 
        sx={{ 
          mb: { xs: 4, md: 6 },
          justifyContent: 'center',
          alignItems: 'stretch'
        }}
      >
        {dashboardCards.map((card) => (
          <Grid 
            item 
            xs={12} 
            sm={6} 
            md={6} 
            lg={3} 
            key={card.to}
            sx={{
              display: 'flex',
              justifyContent: 'center'
            }}
          >
            <Card 
              sx={{ 
                height: '100%',
                width: '100%',
                maxWidth: { xs: '100%', sm: '300px', md: '280px', lg: '100%' },
                borderRadius: 3,
                transition: 'all 0.3s ease',
                position: 'relative',
                overflow: 'hidden',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                '&:hover': {
                  transform: { xs: 'translateY(-4px)', md: 'translateY(-12px)' },
                  boxShadow: theme.shadows[12],
                },
                '&:before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '4px',
                  background: card.gradient,
                },
              }}
            >
              <CardActionArea 
                onClick={() => navigate(card.to)}
                sx={{ 
                  height: '100%',
                  flex: 1,
                  p: { xs: 3, md: 4 },
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  minHeight: { xs: 200, md: 220 },
                }}
              >
                <Box 
                  sx={{ 
                    color: card.color,
                    mb: 2,
                    p: { xs: 1.5, md: 2 },
                    borderRadius: 2,
                    backgroundColor: `${card.color}15`,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      backgroundColor: `${card.color}25`,
                      transform: 'scale(1.1)',
                    },
                  }}
                >
                  {card.icon}
                </Box>
                <Typography 
                  variant="h6" 
                  component="h3" 
                  sx={{ 
                    fontWeight: 600,
                    mb: 1,
                    color: 'text.primary',
                    fontSize: { xs: '1.1rem', md: '1.25rem' },
                  }}
                >
                  {card.title}
                </Typography>
                <Typography 
                  variant="body2" 
                  color="text.secondary"
                  sx={{ 
                    flexGrow: 1,
                    lineHeight: 1.5,
                    fontSize: { xs: '0.875rem', md: '0.95rem' },
                  }}
                >
                  {card.description}
                </Typography>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
};

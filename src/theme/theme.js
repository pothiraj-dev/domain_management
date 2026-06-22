import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#2c3e50', // Deep Slate Blue/Grey
      light: '#34495e',
      dark: '#233140',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#4a6f8a', // Muted Teal/Blue
      light: '#5c84a0',
      dark: '#385971',
      contrastText: '#ffffff',
    },
    error: {
      main: '#e74c3c',
    },
    warning: {
      main: '#f39c12',
    },
    info: {
      main: '#3498db',
    },
    success: {
      main: '#2ecc71',
    },
    background: {
      default: '#f4f6f8', // Soft, light grey background
      paper: '#ffffff',
    },
    text: {
      primary: '#2c3e50',
      secondary: '#5a6e81',
      disabled: '#9ca3af',
    },
    divider: '#dfe4e8',
  },
  typography: {
    fontFamily: [
      'Inter',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h1: { fontWeight: 700, fontSize: '2.5rem', color: '#2c3e50' },
    h2: { fontWeight: 700, fontSize: '2rem', color: '#2c3e50' },
    h3: { fontWeight: 700, fontSize: '1.75rem', color: '#2c3e50' },
    h4: { // Page Titles
      fontWeight: 600,
      fontSize: '1.5rem',
      color: '#34495e',
      marginBottom: '1rem',
    },
    h5: { fontWeight: 600, fontSize: '1.25rem', color: '#34495e' },
    h6: { fontWeight: 600, fontSize: '1rem', color: '#34495e' },
    button: {
      fontWeight: 600,
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 8, // Softer corners
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          padding: '10px 22px',
          transition: 'background-color 0.3s ease',
        },
        containedPrimary: {
          '&:hover': {
            backgroundColor: '#34495e',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
          border: '1px solid #e0e0e0',
          transition: 'box-shadow 0.3s ease',
          '&:hover': {
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.1)',
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          border: '1px solid #dfe4e8',
        },
      },
    },
    MuiAppBar: {
      defaultProps: {
        elevation: 0,
        position: 'static',
      },
      styleOverrides: {
        root: {
          backgroundColor: '#ffffff',
          color: '#2c3e50',
          borderBottom: '1px solid #dfe4e8',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          background: '#2c3e50',
          color: '#ffffff',
          borderRight: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 500,
        }
      }
    },
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
        fullWidth: true,
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          backgroundColor: '#f4f6f8',
          '& .MuiTableCell-root': {
            fontWeight: 600,
            color: '#34495e',
          }
        }
      }
    },
  },
});

export default theme;
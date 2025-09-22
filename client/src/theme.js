import { createMuiTheme } from '@material-ui/core/styles'

// Global theme to modernize the entire UI
const theme = createMuiTheme({
  palette: {
    type: 'light',
    primary: { main: '#1976d2' }, // Adroit blue
    secondary: { main: '#764ba2' }, // Gradient purple
    success: { main: '#2e7d32' },
    warning: { main: '#ed6c02' },
    error: { main: '#d32f2f' },
    info: { main: '#0288d1' },
    background: {
      default: '#f5f5f8',
      paper: '#ffffff'
    }
  },
  typography: {
    fontFamily: 'Roboto, Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif',
    h1: { fontWeight: 800 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 }
  },
  shape: { borderRadius: 10 },
  overrides: {
    MuiPaper: {
      rounded: { borderRadius: 12 },
      elevation1: { boxShadow: '0 6px 18px rgba(0,0,0,0.06)' }
    },
    MuiButton: {
      root: { borderRadius: 10, padding: '8px 16px' },
      containedPrimary: {
        background: 'linear-gradient(135deg, #667eea 0%, #1976d2 100%)',
        boxShadow: '0 6px 16px rgba(25,118,210,0.35)'
      }
    },
    MuiTableHead: {
      root: { backgroundColor: '#f0f4ff' }
    },
    MuiTableCell: {
      head: { fontWeight: 700 }
    },
    MuiTextField: {
      root: { backgroundColor: '#fff' }
    },
    MuiAppBar: {
      colorPrimary: { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }
    }
  }
})

export default theme

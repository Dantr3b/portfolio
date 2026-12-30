import { createRoot } from 'react-dom/client'
import App from './app/App'
import '@fontsource-variable/manrope'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles/main.css'

createRoot(document.getElementById('root')!).render(<App />)

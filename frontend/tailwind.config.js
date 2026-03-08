/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        // Dark SOC Theme - Primary Background (#0B1220)
        'soc-dark': '#0d1117',
        'soc-darker': '#070B14',
        'soc-surface': '#161b22',
        'soc-card': '#1a2332',
        'soc-border': '#30363d',
        'soc-muted': '#6e7681',
        
        // Legacy support
        'apex-dark': '#0B1220',
        'apex-darker': '#070B14',
        'apex-surface': '#111827',
        'apex-muted': '#2d3748',
        'apex-blue': '#3b82f6',
        'apex-cyan': '#06b6d4',
        'apex-teal': '#14b8a6',
        
        // Severity Colors
        'severity-critical': '#f85149',
        'severity-high': '#f0883e',
        'severity-medium': '#d29922',
        'severity-low': '#3fb950',
        'severity-info': '#58a6ff',
        
        // Legacy severity colors
        'apex-red': '#f85149',
        'apex-orange': '#f0883e',
        'apex-yellow': '#d29922',
        'apex-green': '#3fb950',
        'apex-purple': '#a855f7',
        'apex-pink': '#f472b6',
        
        // Attack Chain Colors
        'attack-initial-access': '#f85149',
        'attack-execution': '#f0883e',
        'attack-persistence': '#d29922',
        'attack-privilege': '#3fb950',
        'attack-defense-evasion': '#58a6ff',
        'attack-credential': '#a855f7',
        'attack-discovery': '#c084fc',
        'attack-lateral': '#f472b6',
        'attack-collection': '#fb923c',
        'attack-c2': '#22c55e',
        'attack-exfiltration': '#ef4444',
        'attack-impact': '#dc2626',
      },
      fontFamily: {
        sans: ['IBM Plex Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(6, 182, 212, 0.15)',
        'glow-red': '0 0 20px rgba(248, 81, 73, 0.15)',
        'glow-orange': '0 0 20px rgba(240, 136, 62, 0.15)',
        'glow-yellow': '0 0 20px rgba(210, 153, 34, 0.15)',
        'glow-green': '0 0 20px rgba(63, 185, 80, 0.15)',
        'glow-blue': '0 0 20px rgba(88, 166, 255, 0.15)',
        'glow-purple': '0 0 20px rgba(168, 85, 247, 0.15)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'card': '0 2px 8px rgba(0, 0, 0, 0.12)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.2)',
      },
      backdropBlur: {
        'glass': '12px',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'fadeIn': 'fadeIn 0.3s ease-in',
        'fadeInUp': 'fadeInUp 0.4s ease-out',
        'fadeInDown': 'fadeInDown 0.4s ease-out',
        'slideDown': 'slideDown 0.3s ease-out',
        'slideUp': 'slideUp 0.3s ease-out',
        'slideInLeft': 'slideInLeft 0.4s ease-out',
        'slideInRight': 'slideInRight 0.4s ease-out',
        'scaleIn': 'scaleIn 0.3s ease-out',
        'float': 'float 3s ease-in-out infinite',
        'scan': 'scan 2s linear infinite',
        'matrix-pulse': 'matrixPulse 2s ease-in-out infinite',
        'connection-line': 'connectionLine 1.5s ease-in-out infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '1', filter: 'brightness(1)' },
          '50%': { opacity: '0.8', filter: 'brightness(1.2)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInDown: {
          '0%': { opacity: '0', transform: 'translateY(-20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        matrixPulse: {
          '0%, 100%': { boxShadow: '0 0 5px currentColor' },
          '50%': { boxShadow: '0 0 20px currentColor' },
        },
        connectionLine: {
          '0%, 100%': { strokeDashoffset: '0' },
          '50%': { strokeDashoffset: '20' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'grid-pattern': 'linear-gradient(to right, rgba(48, 54, 61, 0.3) 1px, transparent 1px), linear-gradient(to bottom, rgba(48, 54, 61, 0.3) 1px, transparent 1px)',
        'cyber-grid': 'linear-gradient(rgba(6, 182, 212, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(6, 182, 212, 0.03) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid': '40px 40px',
        'cyber': '50px 50px',
      },
      borderRadius: {
        'card': '8px',
      },
    },
  },
  plugins: [],
}

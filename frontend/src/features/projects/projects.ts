export type Project = {
  slug: string
  title: string
  subtitle: string
  category: string
  year: string
  description: string
  problem: string
  features: string[]
  architecture: string
  stack: string[]
  accent: string
  thumbnail?: string
  screens?: Array<{ image: string; alt_text?: string }>
  videoUrl?: string
  github?: string
  live?: string
  previewMode?: 'live' | 'image' | 'video'
  featured: boolean
}

export const projects: Project[] = [
  {
    slug: 'careerpilot-ai',
    title: 'CareerPilot AI',
    subtitle: 'An intelligent career and resume workspace',
    category: 'AI Product',
    year: '2026',
    description: 'AI-powered career and resume assistance platform for turning professional goals into structured, actionable journeys.',
    problem: 'Job seekers need clearer, faster ways to evaluate resumes and identify career opportunities.',
    features: ['Resume analysis', 'Career guidance', 'AI-assisted recommendations', 'Structured user workflows'],
    architecture: 'React and Vite deliver the experience, Django REST Framework handles domain services, and MySQL manages persistent application data.',
    stack: ['React', 'Vite', 'Django REST', 'MySQL', 'AI'],
    accent: '#72acff',
    featured: true,
  },
  {
    slug: 'quantedge-ai',
    title: 'QuantEdge AI',
    subtitle: 'Market intelligence for the Indian stock market',
    category: 'Fintech / ML',
    year: '2026',
    description: 'An AI-assisted stock analysis and paper trading application built around market data, visualization, and machine learning.',
    problem: 'Retail traders need a focused environment to study signals and test ideas without risking real capital.',
    features: ['Market analytics', 'Paper trading', 'Plotly visualization', 'Local LLM integration'],
    architecture: 'A Streamlit interface connects analytics pipelines, machine learning modules, and an Ollama-powered local intelligence layer.',
    stack: ['Python', 'Streamlit', 'Machine Learning', 'Plotly', 'Ollama'],
    accent: '#66d8b0',
    featured: true,
  },
  {
    slug: 'bci-home-automation',
    title: 'BCI Home',
    subtitle: 'Controlling environments through neural intent',
    category: 'BCI / IoT',
    year: '2025',
    description: 'A brain-computer-interface-based home automation prototype using DIY EEG signals and embedded control.',
    problem: 'Making physical environments accessible through alternative input methods.',
    features: ['EEG signal acquisition', 'Intent classification', 'Smart device control', 'Real-time feedback'],
    architecture: 'DIY EEG input feeds a signal-processing pipeline that maps recognized intent to device commands through an automation controller.',
    stack: ['DIY EEG', 'Python', 'Machine Learning', 'IoT'],
    accent: '#b18cff',
    featured: true,
  },
  {
    slug: 'gesture-smart-home',
    title: 'Gesture Home',
    subtitle: 'Natural control without physical switches',
    category: 'Computer Vision',
    year: '2025',
    description: 'A computer vision system that translates hand gestures into smart home automation commands.',
    problem: 'Touch-free interaction can offer faster and more accessible environmental control.',
    features: ['Hand landmark tracking', 'Gesture recognition', 'Arduino integration', 'Low-latency control'],
    architecture: 'MediaPipe and OpenCV detect gestures, Python interprets intent, and Arduino controls connected home devices.',
    stack: ['Python', 'OpenCV', 'MediaPipe', 'Arduino'],
    accent: '#ff9b73',
    featured: false,
  },
  {
    slug: 'cybersecurity-threat-analysis',
    title: 'ThreatLens',
    subtitle: 'Machine learning for security signals',
    category: 'Cybersecurity',
    year: '2025',
    description: 'A machine-learning approach to identifying and analyzing cybersecurity threats in security data.',
    problem: 'Teams need practical analytical workflows for uncovering patterns in complex threat datasets.',
    features: ['Threat data analysis', 'Feature engineering', 'Classification', 'Pattern visualization'],
    architecture: 'Data is cleaned and analyzed in Python, transformed into features, and passed through machine-learning classification workflows.',
    stack: ['Python', 'Scikit-learn', 'Pandas', 'NumPy'],
    accent: '#ff7186',
    featured: false,
  },
  {
    slug: 'event-management-system',
    title: 'EventFlow',
    subtitle: 'A practical system for organizing events',
    category: 'Full-Stack Web',
    year: '2024',
    description: 'An event management platform for organizing event details, records, and administrative workflows.',
    problem: 'Manual event coordination creates disconnected records and inefficient planning workflows.',
    features: ['Event records', 'Administrative workflows', 'Persistent data', 'Responsive interfaces'],
    architecture: 'Server-rendered PHP workflows are supported by MySQL-backed records and a focused HTML, CSS, and JavaScript interface.',
    stack: ['PHP', 'MySQL', 'HTML', 'CSS', 'JavaScript'],
    accent: '#e6bb67',
    featured: false,
  },
]

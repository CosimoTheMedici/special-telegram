// Copyright (c) 2026 Refours System. All rights reserved. Proprietary and confidential; see LICENSE.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './style.css';
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);

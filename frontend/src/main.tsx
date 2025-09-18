import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import App from './App'
import Discover from './pages/Discover'
import RecipeDetail from './pages/RecipeDetail'
import Planner from './pages/Planner'
import Grocery from './pages/Grocery'
import Profile from './pages/Profile'

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Discover /> },
      { path: 'recipe/:id', element: <RecipeDetail /> },
      { path: 'planner', element: <Planner /> },
      { path: 'grocery', element: <Grocery /> },
      { path: 'profile', element: <Profile /> }
    ]
  }
])

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
)

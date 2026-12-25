import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'

import { AmbientLeaves } from '../components/AmbientLeaves'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'

export function MainLayout() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0 })
    }
  }, [pathname])

  return (
    <div className="relative flex min-h-screen flex-col bg-bg-dark text-off-white">
      <AmbientLeaves />
      <Navbar />
      <main className="relative z-10 flex-1">
        <Outlet />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  )
}

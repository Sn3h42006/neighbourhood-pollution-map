'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Zap } from 'lucide-react'

export function SeedButton() {
  const [loading, setLoading] = useState(false)
  const [seeded, setSeeded] = useState(false)

  const handleSeed = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/seed', { method: 'POST' })
      const data = await response.json()
      if (data.success) {
        setSeeded(true)
        // Refresh page to show new data
        setTimeout(() => {
          window.location.reload()
        }, 1000)
      }
    } catch (error) {
      console.error('[v0] Error seeding data:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleSeed}
      disabled={loading || seeded}
      title="Load demo hotspots and reports"
    >
      <Zap className="w-4 h-4 mr-2" />
      {seeded ? 'Demo Loaded' : loading ? 'Loading...' : 'Load Demo'}
    </Button>
  )
}

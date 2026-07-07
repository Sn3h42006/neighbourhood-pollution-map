'use client'

import { useState, useRef, useEffect } from 'react'
import { submitPollutionReport } from '@/app/actions/reports'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { AlertCircle, MapPin, Camera, Loader2, CheckCircle } from 'lucide-react'

export function ReportForm() {
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
          })
        },
        (error) => {
          console.error('[v0] Geolocation error:', error)
        }
      )
    }
  }, [])

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setPhotoPreview(event.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!location) {
      setError('Please enable location access')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const formData = new FormData(e.currentTarget)
      formData.append('latitude', location.lat.toString())
      formData.append('longitude', location.lon.toString())

      const result = await submitPollutionReport(formData)
      if (result.success) {
        setSuccess(true)
        if (formRef.current) formRef.current.reset()
        setPhotoPreview(null)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-card rounded-lg border border-border shadow-sm">
      <h2 className="text-2xl font-bold text-foreground mb-2">Report Pollution</h2>
      <p className="text-sm text-muted-foreground mb-6">
        Help us detect pollution hotspots by uploading a photo and details of what you see
      </p>

      <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
        {/* Location Display */}
        <div className="flex items-center gap-2 p-3 bg-secondary/10 rounded-lg border border-secondary/20">
          <MapPin className="w-5 h-5 text-secondary" />
          <div className="text-sm">
            {location ? (
              <p className="text-foreground font-medium">
                Location: {location.lat.toFixed(4)}°, {location.lon.toFixed(4)}°
              </p>
            ) : (
              <p className="text-muted-foreground">Detecting location...</p>
            )}
          </div>
        </div>

        {/* Pollution Type */}
        <div className="space-y-2">
          <Label htmlFor="pollutionType" className="text-foreground font-medium">
            Type of Pollution
          </Label>
          <select
            id="pollutionType"
            name="pollutionType"
            required
            className="w-full px-4 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Select type...</option>
            <option value="smoke">Smoke</option>
            <option value="dust">Dust/Particulates</option>
            <option value="industrial">Industrial Emissions</option>
            <option value="vehicle">Vehicle Emissions</option>
            <option value="fire">Fire/Burning</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Severity */}
        <div className="space-y-2">
          <Label htmlFor="severity" className="text-foreground font-medium">
            Severity (1-10)
          </Label>
          <input
            id="severity"
            type="range"
            name="severity"
            min="1"
            max="10"
            defaultValue="5"
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Mild</span>
            <span>Severe</span>
          </div>
        </div>

        {/* Photo Upload */}
        <div className="space-y-2">
          <Label htmlFor="photo" className="text-foreground font-medium">
            Upload Photo
          </Label>
          <div
            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:bg-secondary/5 transition"
            onClick={() => photoInputRef.current?.click()}
          >
            {photoPreview ? (
              <div className="space-y-3">
                <img src={photoPreview} alt="Preview" className="max-h-48 mx-auto rounded-lg" />
                <p className="text-sm text-muted-foreground">Click to change photo</p>
              </div>
            ) : (
              <div className="space-y-2">
                <Camera className="w-12 h-12 mx-auto text-muted-foreground" />
                <p className="text-foreground font-medium">Click to upload or drag and drop</p>
                <p className="text-xs text-muted-foreground">PNG, JPG up to 10MB</p>
              </div>
            )}
          </div>
          <input
            ref={photoInputRef}
            id="photo"
            type="file"
            name="photo"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description" className="text-foreground font-medium">
            Description (Optional)
          </Label>
          <Textarea
            id="description"
            name="description"
            placeholder="Describe what you see - sources, wind direction, nearby facilities..."
            className="min-h-24 bg-background text-foreground border-border focus:ring-primary"
          />
        </div>

        {/* Error */}
        {error && (
          <div className="flex gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="flex gap-2 p-3 bg-primary/10 border border-primary/20 rounded-lg">
            <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <p className="text-sm text-primary">Report submitted! Thanks for helping us monitor air quality.</p>
          </div>
        )}

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isLoading || !location}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Submitting...
            </>
          ) : (
            'Submit Report'
          )}
        </Button>
      </form>
    </div>
  )
}

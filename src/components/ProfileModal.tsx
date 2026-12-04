import { useState } from 'react'
import { X } from 'lucide-react'
import type { UserProfile, EntityType } from '../context/AuthContext'

interface ProfileModalProps {
  profile: UserProfile | null
  onClose: () => void
  onSave: (fields: Pick<UserProfile, 'first_name' | 'last_name' | 'mobile' | 'entity_type'>) => Promise<{ error: Error | null }>
}

export function ProfileModal({ profile, onClose, onSave }: ProfileModalProps) {
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [entityType, setEntityType] = useState<EntityType>(profile?.entity_type === 'bank_nbfc' ? 'bank_nbfc' : 'amc')

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSaving(true)
    const form = new FormData(event.currentTarget)
    const result = await onSave({
      first_name: String(form.get('first_name') ?? '').trim() || null,
      last_name: String(form.get('last_name') ?? '').trim() || null,
      mobile: String(form.get('mobile') ?? '').trim() || null,
      entity_type: entityType,
    })
    setIsSaving(false)
    if (result.error) setError(result.error.message)
    else onClose()
  }

  return (
    <div className="profile-settings-backdrop" role="presentation">
      <section className="profile-settings-modal" role="dialog" aria-modal="true" aria-labelledby="profile-settings-title">
        <button type="button" className="auth-modal-close" onClick={onClose} aria-label="Close profile settings"><X size={17} /></button>
        <p className="eyebrow">ACCOUNT</p>
        <h2 id="profile-settings-title">Profile Settings</h2>
        <form onSubmit={(event) => void submit(event)}>
          <label className="onboarding-field">First Name<input name="first_name" defaultValue={profile?.first_name ?? ''} required /></label>
          <label className="onboarding-field">Last Name<input name="last_name" defaultValue={profile?.last_name ?? ''} required /></label>
          <label className="onboarding-field">Mobile Number<input name="mobile" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} defaultValue={profile?.mobile ?? ''} /></label>
          <fieldset className="entity-choice">
            <legend>Entity Type</legend>
            <label className={entityType === 'amc' ? 'selected' : ''}>
              <input type="radio" name="profileEntityType" checked={entityType === 'amc'} onChange={() => setEntityType('amc')} /> Asset Management Company (AMC)
            </label>
            <label className={entityType === 'bank_nbfc' ? 'selected' : ''}>
              <input type="radio" name="profileEntityType" checked={entityType === 'bank_nbfc'} onChange={() => setEntityType('bank_nbfc')} /> Bank / NBFC
            </label>
          </fieldset>
          {error && <p className="onboarding-error" role="alert">{error}</p>}
          <button type="submit" className="reconciler-button reconciler-button-primary onboarding-submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save changes'}</button>
        </form>
      </section>
    </div>
  )
}


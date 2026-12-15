import { Modal } from './Modal'
import { LIFETIME_PRICE_INR } from '../lib/plan'
import { setData, getData } from '../lib/store'
import { setSettings } from '../lib/actions'
import { money } from '../lib/format'

// Checkout is not connected yet. In a dev build the button unlocks locally so every feature can be tested.
export const Paywall = ({ reason, onClose }: { reason: string; onClose: () => void }) => {
  const dev = import.meta.env.DEV
  const unlock = () => {
    setData(setSettings(getData(), { plan: 'lifetime' }))
    onClose()
  }
  return (
    <Modal title="Unlock YearMaxx for life" onClose={onClose}>
      <p>{reason}</p>
      <ul className="checks">
        <li>All 32 themes</li>
        <li>Unlimited goals and transactions</li>
        <li>Voice capture with a monthly allowance</li>
        <li>One payment, access for life</li>
      </ul>
      <p className="big">{money(LIFETIME_PRICE_INR, 'INR')} once</p>
      {dev ? (
        <button className="btn" onClick={unlock}>Unlock locally (dev build only)</button>
      ) : (
        <p className="muted small">Checkout is not connected yet. Connect a payment provider to sell this plan.</p>
      )}
    </Modal>
  )
}

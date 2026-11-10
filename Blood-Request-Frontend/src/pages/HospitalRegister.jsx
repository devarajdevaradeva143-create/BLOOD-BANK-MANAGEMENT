import { isNativeApp } from '../lib/platform'
import NativeRegister from './HospitalRegister.native'
import WebRegister from './HospitalRegister.web'

/**
 * Web (browser) keeps the legacy register page; the Capacitor app
 * gets the mobile-first redesigned page.
 */
export default function HospitalRegister(props) {
  return isNativeApp() ? <NativeRegister {...props} /> : <WebRegister {...props} />
}

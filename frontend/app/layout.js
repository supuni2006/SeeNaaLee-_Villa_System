import './globals.css';
import Shell from './shell';
export const metadata = { title: 'SeeNaaLee Villa' };
export default function Layout({ children }) {
  return <html lang="en"><body suppressHydrationWarning><Shell>{children}</Shell></body></html>;
}

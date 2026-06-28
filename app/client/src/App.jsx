// client/src/App.jsx
// Root component. Wraps the whole app in BrowserRouter and declares every route.
// Navbar and Footer live outside Routes so they render on every page.
//
// ENHANCEMENT (Milestone 2):
//   - ErrorBoundary wraps the entire app so any uncaught render error shows
//     a branded recovery screen instead of a blank white page.
//   - CartProvider gives every component in the tree access to cart state
//     via the useCart hook, eliminating the need to prop drill cart data.

import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import { CartProvider } from './context/CartContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetail from './pages/ProductDetail'
import Magazine from './pages/Magazine'
import Article from './pages/Article'
import About from './pages/About'
import Arcade from './pages/Arcade'

export default function App() {
  return (
    // ErrorBoundary is the outermost wrapper so it can catch errors from any component,
    // including Navbar and Footer. It must live outside BrowserRouter so routing still
    // works on the fallback screen's reload button.
    <ErrorBoundary>
      {/* CartProvider makes cart state available to all descendants via useCart() */}
      <CartProvider>
        <BrowserRouter>
          <Navbar />
          <Routes>
            <Route path="/"                element={<Home />} />
            <Route path="/shop"            element={<Shop />} />
            <Route path="/shop/:id"        element={<ProductDetail />} />   {/* :id is the product slug */}
            <Route path="/magazine"        element={<Magazine />} />
            <Route path="/magazine/:slug"  element={<Article />} />         {/* :slug is the article slug */}
            <Route path="/about"           element={<About />} />
            <Route path="/arcade"          element={<Arcade />} />          {/* dedicated game page */}
          </Routes>
          <Footer />
        </BrowserRouter>
      </CartProvider>
    </ErrorBoundary>
  )
}

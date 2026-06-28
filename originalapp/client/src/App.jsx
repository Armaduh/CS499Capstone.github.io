import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetail from './pages/ProductDetail'
import Magazine from './pages/Magazine'
import Article from './pages/Article'
import About from './pages/About'

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/"                element={<Home />} />
        <Route path="/shop"            element={<Shop />} />
        <Route path="/shop/:id"        element={<ProductDetail />} />
        <Route path="/magazine"        element={<Magazine />} />
        <Route path="/magazine/:slug"  element={<Article />} />
        <Route path="/about"           element={<About />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  )
}

// client/src/context/CartContext.jsx
// Global cart state managed with React Context + useReducer.
// Any component in the tree can read cart contents or dispatch cart actions
// without prop drilling.
//
// ENHANCEMENT (Milestone 2): Previously the "Add to Cart" button on ProductDetail
// set a local `added` boolean for 2 seconds and then did nothing, there was no
// persistent cart state anywhere. This context provides a real cart that tracks
// items, quantities, and totals across the session.
//
// State is persisted to sessionStorage so the cart survives page refreshes
// within the same browser session, but is cleared when the tab closes.

import { createContext, useContext, useReducer, useEffect } from 'react'

// --- Action types -----------------------------------------------------------
const ADD_ITEM    = 'ADD_ITEM'
const REMOVE_ITEM = 'REMOVE_ITEM'
const UPDATE_QTY  = 'UPDATE_QTY'
const CLEAR_CART  = 'CLEAR_CART'

// --- Reducer ----------------------------------------------------------------
// Pure function: takes the current state and an action, returns the next state.
// No side effects here, sessionStorage persistence is handled in the provider.

function cartReducer(state, action) {
  switch (action.type) {

    case ADD_ITEM: {
      const existing = state.items.find(i => i.id === action.payload.id)
      if (existing) {
        // Item already in cart: increment its quantity
        return {
          ...state,
          items: state.items.map(i =>
            i.id === action.payload.id
              ? { ...i, quantity: i.quantity + 1 }
              : i
          )
        }
      }
      // New item: append with quantity 1
      return {
        ...state,
        items: [...state.items, { ...action.payload, quantity: 1 }]
      }
    }

    case REMOVE_ITEM:
      return {
        ...state,
        items: state.items.filter(i => i.id !== action.payload.id)
      }

    case UPDATE_QTY: {
      const { id, quantity } = action.payload
      // If quantity drops to 0 or below, remove the item entirely
      if (quantity <= 0) {
        return { ...state, items: state.items.filter(i => i.id !== id) }
      }
      return {
        ...state,
        items: state.items.map(i => i.id === id ? { ...i, quantity } : i)
      }
    }

    case CLEAR_CART:
      return { ...state, items: [] }

    default:
      return state
  }
}

// --- Initial state ----------------------------------------------------------
// Attempt to rehydrate from sessionStorage on first load.
// Falls back to an empty cart if nothing is stored or parsing fails.

function getInitialState() {
  try {
    const stored = sessionStorage.getItem('armadamfg-cart')
    if (stored) return JSON.parse(stored)
  } catch {
    // Silently ignore parse errors and start fresh
  }
  return { items: [] }
}

// --- Context ----------------------------------------------------------------
const CartContext = createContext(null)

/**
 * CartProvider
 * Wrap your app (or a subtree) with this to give descendants access to cart state.
 */
export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, getInitialState)

  // Persist cart to sessionStorage whenever items change
  useEffect(() => {
    try {
      sessionStorage.setItem('armadamfg-cart', JSON.stringify(state))
    } catch {
      // sessionStorage may be unavailable in some environments; fail silently
    }
  }, [state])

  // Derived values computed here so consumers don't have to calculate them
  const itemCount = state.items.reduce((sum, i) => sum + i.quantity, 0)
  const total = state.items.reduce((sum, i) => sum + i.price * i.quantity, 0)

  // Action creators kept here to avoid importing action type constants in consumers
  const addItem    = (product) => dispatch({ type: ADD_ITEM,    payload: product })
  const removeItem = (id)      => dispatch({ type: REMOVE_ITEM, payload: { id } })
  const updateQty  = (id, qty) => dispatch({ type: UPDATE_QTY,  payload: { id, quantity: qty } })
  const clearCart  = ()        => dispatch({ type: CLEAR_CART })

  return (
    <CartContext.Provider value={{
      items: state.items,
      itemCount,
      total,
      addItem,
      removeItem,
      updateQty,
      clearCart
    }}>
      {children}
    </CartContext.Provider>
  )
}

/**
 * useCart
 * Custom hook for consuming cart context. Throws if used outside a CartProvider.
 */
export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within a CartProvider')
  return ctx
}

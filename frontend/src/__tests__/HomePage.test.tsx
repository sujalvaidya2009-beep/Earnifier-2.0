import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import '../i18n'
import { App } from '../App'

describe('Earnifier 2.0 UI', () => {
  it('shows the login page before the homepage when signed out', async () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(await screen.findByRole('heading', { name: /Welcome back/i })).toBeInTheDocument()
  })

  it('renders the hero headline and Coming soon badges honestly on /home', () => {
    window.history.pushState({}, '', '/home')
    render(<App />)
    expect(screen.getByRole('heading', { name: /Smarter Farming\. Greater Earnings\./i })).toBeInTheDocument()
    expect(screen.getAllByText(/Coming soon/i).length).toBeGreaterThanOrEqual(4)
  })

  it('switches language between English, Hindi, and Marathi', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/home')
    render(<App />)

    const selector = screen.getAllByLabelText(/Language/i)[0]
    await user.selectOptions(selector, 'hi')
    expect(screen.getByRole('heading', { name: /स्मार्ट खेती। ज़्यादा कमाई।/i })).toBeInTheDocument()

    await user.selectOptions(selector, 'mr')
    expect(screen.getByRole('heading', { name: /स्मार्ट शेती\. अधिक उत्पन्न\./i })).toBeInTheDocument()

    await user.selectOptions(selector, 'en')
  })

  it('does not offer Admin as a public signup role', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/signup')
    render(<App />)

    const roleSelect = screen.getByLabelText(/Account type/i)
    const options = Array.from(roleSelect.querySelectorAll('option')).map((o) => o.value)
    expect(options).toEqual(['farmer', 'buyer', 'supplier'])
    expect(options).not.toContain('admin')

    await user.selectOptions(roleSelect, 'supplier')
    expect(screen.getByText(/must be approved by an Admin/i)).toBeInTheDocument()
  })

  it('translates Phase 2-6 pages cleanly into Hindi and Marathi', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/ai-tools/crop')
    render(<App />)

    const selector = screen.getAllByLabelText(/Language|भाषा/i)[0]
    await user.selectOptions(selector, 'hi')
    expect(screen.getByRole('heading', { name: /फसल सुझाव/i })).toBeInTheDocument()

    await user.selectOptions(selector, 'mr')
    expect(screen.getByRole('heading', { name: /पीक शिफारस/i })).toBeInTheDocument()

    await user.selectOptions(selector, 'en')
    expect(screen.getByRole('heading', { name: /Crop Recommendation/i })).toBeInTheDocument()
  })

  it('renders the How It Works page with interactive role tabs and EN/HI/MR text', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/how-it-works')
    render(<App />)

    expect(screen.getByRole('heading', { name: /How Earnifier 2\.0 Works/i })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: /Supplier/i }))
    expect(screen.getByText(/oversell protection/i)).toBeInTheDocument()

    const selector = screen.getAllByLabelText(/Language|भाषा/i)[0]
    await user.selectOptions(selector, 'hi')
    expect(screen.getByRole('heading', { name: /Earnifier 2\.0 कैसे काम करता है/i })).toBeInTheDocument()

    await user.selectOptions(selector, 'mr')
    expect(screen.getByRole('heading', { name: /Earnifier 2\.0 कसे काम करते/i })).toBeInTheDocument()

    await user.selectOptions(selector, 'en')
  })
})

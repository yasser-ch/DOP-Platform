import { Link } from 'react-router'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

// type="button" par défaut : évite l'envoi involontaire d'un formulaire.
export function Button({ variant = 'primary', className = '', type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={`ds-btn ds-btn--${variant} ${className}`.trim()} {...rest} />
}

interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string
  variant?: ButtonVariant
}

// Un lien qui a l'apparence d'un bouton (navigation, pas action).
export function ButtonLink({ variant = 'primary', className = '', href, ...rest }: ButtonLinkProps) {
  return <Link to={href} className={`ds-btn ds-btn--${variant} ${className}`.trim()} {...rest} />
}

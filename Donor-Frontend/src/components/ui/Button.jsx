const variants = {
  primary: "btn-primary",
  outline: "btn-secondary",
  light:
    "btn-secondary text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40",
};

export default function Button({
  children,
  type = "button",
  onClick,
  disabled = false,
  variant = "primary",
  className = "",
  ...rest
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${variants[variant] || variants.primary} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

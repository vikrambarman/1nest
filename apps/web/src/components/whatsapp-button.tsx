type WhatsAppButtonProps = {
  message?: string;
  label?: string;
};

export function WhatsAppButton({
  message = "Hi 1nest, I need service assistance.",
  label = "WhatsApp Support",
}: WhatsAppButtonProps) {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  if (!number) {
    return null;
  }

  const href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white hover:bg-green-700"
    >
      {label}
    </a>
  );
}
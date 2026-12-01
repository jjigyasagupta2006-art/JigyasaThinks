import { useForm, ValidationError } from '@formspree/react';

export default function ContactPopup({ onClose }: { onClose: () => void }) {
    const [state, handleSubmit] = useForm("xaqpgpnn");

    const fieldStyle: React.CSSProperties = {
        width: '100%',
        background: '#F5F5F5',
        borderRadius: '6px',
        border: 'none',
        outline: 'none',
        padding: '0 17px',
        boxSizing: 'border-box',
        fontFamily: '"SF Pro", -apple-system, sans-serif',
        fontWeight: 400,
        fontSize: '16px',
        lineHeight: '19px',
        color: '#303030',
    };

    const placeholderColor = 'rgba(184, 55, 87, 0.8)';

    return (
        <>
            {/* Force identical styling on all inputs */}
            <style>{`
                .contact-popup-input,
                .contact-popup-input[type="text"],
                .contact-popup-input[inputmode="email"],
                input.contact-popup-input,
                textarea.contact-popup-input {
                    -webkit-appearance: none !important;
                    appearance: none !important;
                    background-color: #F5F5F5 !important;
                    background: #F5F5F5 !important;
                    border: none !important;
                    border-radius: 6px !important;
                    outline: none !important;
                    box-shadow: none !important;
                    font-family: 'SF Pro', -apple-system, sans-serif !important;
                    font-weight: 400 !important;
                    font-size: 16px !important;
                    line-height: 19px !important;
                    color: #303030 !important;
                    width: 100% !important;
                    padding: 0 17px !important;
                    box-sizing: border-box !important;
                    display: block !important;
                }
                input.contact-popup-input {
                    height: 58px !important;
                    min-height: 58px !important;
                }
                textarea.contact-popup-input {
                    height: 180px !important;
                    min-height: 180px !important;
                    padding: 18px 17px !important;
                    resize: none !important;
                }
                .contact-popup-input::placeholder {
                    color: ${placeholderColor} !important;
                    opacity: 1 !important;
                }
                .contact-popup-input:focus {
                    outline: none !important;
                    box-shadow: none !important;
                }
                .contact-popup-input:-webkit-autofill,
                .contact-popup-input:-webkit-autofill:hover,
                .contact-popup-input:-webkit-autofill:focus {
                    -webkit-box-shadow: 0 0 0 1000px #F5F5F5 inset !important;
                    -webkit-text-fill-color: #303030 !important;
                    background-color: #F5F5F5 !important;
                }
            `}</style>

            {/* Backdrop */}
            <div
                onClick={onClose}
                style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 9999,
                    backgroundColor: 'rgba(0, 0, 0, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '24px',
                }}
            >
                {/* Card — 598×436 from Figma */}
                <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        width: '100%',
                        maxWidth: '598px',
                        height: 'auto',
                        backgroundColor: '#FFFFFF',
                        border: '0.5px solid #000000',
                        borderRadius: '10px',
                        padding: '52px 48px 44px 48px',
                        boxSizing: 'border-box',
                        position: 'relative',
                    }}
                >
                    {/* Close button */}
                    <button
                        onClick={onClose}
                        style={{
                            position: 'absolute',
                            top: '14px',
                            right: '14px',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '4px',
                            lineHeight: 1,
                        }}
                    >
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <path d="M4 4L14 14M14 4L4 14" stroke="#303030" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                    </button>

                    {state.succeeded ? (
                        <div style={{ textAlign: 'center', padding: '80px 0' }}>
                            <p style={{
                                fontFamily: '"SF Pro", -apple-system, sans-serif',
                                fontWeight: 510,
                                fontSize: '20px',
                                color: '#900225',
                                margin: '0 0 8px 0',
                            }}>Message sent!</p>
                            <p style={{
                                fontFamily: '"SF Pro", -apple-system, sans-serif',
                                fontWeight: 400,
                                fontSize: '16px',
                                color: 'rgba(184, 55, 87, 0.8)',
                                margin: 0,
                            }}>I'll get back to you soon.</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '24px',
                        }}>
                            {/* Your Name */}
                            <input
                                className="contact-popup-input"
                                type="text"
                                name="name"
                                placeholder="Your Name"
                                required
                                style={{ ...fieldStyle, height: '58px' }}
                            />

                            {/* Email — identical to Name */}
                            <div style={{ width: '100%' }}>
                                <input
                                    className="contact-popup-input"
                                    type="text"
                                    inputMode="email"
                                    name="email"
                                    placeholder="Email"
                                    required
                                    style={{ ...fieldStyle, height: '58px' }}
                                />
                                <ValidationError prefix="Email" field="email" errors={state.errors} />
                            </div>

                            {/* Message */}
                            <div style={{ width: '100%' }}>
                                <textarea
                                    className="contact-popup-input"
                                    name="message"
                                    placeholder="Message"
                                    required
                                    style={{
                                        ...fieldStyle,
                                        height: '180px',
                                        padding: '18px 17px',
                                        resize: 'none',
                                    }}
                                />
                                <ValidationError prefix="Message" field="message" errors={state.errors} />
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={state.submitting}
                                style={{
                                    width: '100%',
                                    height: '48px',
                                    background: 'rgba(255, 193, 208, 0.4)',
                                    border: '1px solid #FFC1D0',
                                    borderRadius: '6px',
                                    fontFamily: '"SF Pro", -apple-system, sans-serif',
                                    fontWeight: 510,
                                    fontSize: '16px',
                                    lineHeight: '19px',
                                    color: '#900225',
                                    cursor: state.submitting ? 'not-allowed' : 'pointer',
                                    opacity: state.submitting ? 0.7 : 1,
                                    transition: 'opacity 0.2s',
                                    boxSizing: 'border-box',
                                }}
                            >
                                {state.submitting ? 'Sending...' : 'Submit'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </>
    );
}

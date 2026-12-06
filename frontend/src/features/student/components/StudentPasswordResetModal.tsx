interface StudentPasswordResetModalProps {
  email: string | undefined
  resetting: boolean
  success: boolean
  error: string | null
  onClose: () => void
  onSend: () => void
}

export function StudentPasswordResetModal({
  email,
  resetting,
  success,
  error,
  onClose,
  onSend,
}: StudentPasswordResetModalProps) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <svg className="w-5 h-5 text-navy" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Şifre Değiştirme
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {success ? (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
            <div className="flex items-start gap-2 text-emerald-800 text-sm font-medium">
              <svg className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.</span>
            </div>
            <p className="text-xs text-emerald-700">
              Lütfen <strong>{email}</strong> adresli kurumsal e-postanızın gelen kutusunu kontrol ediniz.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                style={{ backgroundColor: '#059669', color: '#ffffff' }}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Tamam
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-slate-600">
              Güvenliğiniz için şifre değiştirme bağlantısı üniversiteye kayıtlı kurumsal e-posta adresinize (<strong>{email}</strong>) gönderilecektir.
            </p>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-700">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="button"
                id="send-reset-link-btn"
                onClick={onSend}
                disabled={resetting}
                style={{ backgroundColor: '#003366', color: '#ffffff' }}
                className="px-4 py-2 bg-navy hover:bg-[#002b57] disabled:opacity-50 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-navy"
              >
                {resetting ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

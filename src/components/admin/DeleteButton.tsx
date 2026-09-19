'use client';

// Silmə düyməsi. Yeganə işi təsdiq soruşmaqdır — `confirm()` brauzerdədir,
// ona görə bu, müştəri komponenti olmalıdır.
//
// Təsdiqsiz silmə burada real riskdir: element silinəndə onun teq bağları,
// mediası və tərcümələri də kaskadla gedir və geri qaytaran düymə yoxdur.
export default function DeleteButton({
    action,
    name,
    value,
    label = 'Sil',
    confirmText,
}: {
    action: (formData: FormData) => Promise<void>;
    name: string;
    value: string;
    label?: string;
    confirmText: string;
}) {
    return (
        <form
            action={action}
            onSubmit={(e) => {
                if (!window.confirm(confirmText)) e.preventDefault();
            }}
        >
            <input type="hidden" name={name} value={value} />
            <button type="submit" className="adm-btn adm-btn-danger">{label}</button>
        </form>
    );
}

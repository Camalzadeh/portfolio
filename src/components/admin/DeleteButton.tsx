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
    // Teq çipləri kimi dar yerlər üçün. Defolt sinif panelin adi düyməsidir.
    className = 'adm-btn adm-btn-danger',
}: {
    action: (formData: FormData) => Promise<void>;
    name: string;
    value: string;
    label?: string;
    confirmText: string;
    className?: string;
}) {
    return (
        <form
            action={action}
            className={'inline'}
            onSubmit={(e) => {
                if (!window.confirm(confirmText)) e.preventDefault();
            }}
        >
            <input type="hidden" name={name} value={value} />
            <button type="submit" className={className}>{label}</button>
        </form>
    );
}

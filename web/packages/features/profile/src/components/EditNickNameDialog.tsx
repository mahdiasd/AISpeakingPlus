import { useEffect, useState } from 'react';
import { GameButton, GameModal, GameText, GameTextField } from '@aispeaking/ui';

export interface EditNickNameDialogProps {
  readonly visible: boolean;
  readonly currentNickName: string;
  readonly errorMessage: string | null;
  readonly onTextChanged: () => void;
  readonly onSave: (nickName: string) => void;
  readonly onDismiss: () => void;
}

export function EditNickNameDialog({
  visible,
  currentNickName,
  errorMessage,
  onTextChanged,
  onSave,
  onDismiss,
}: EditNickNameDialogProps) {
  const [value, setValue] = useState(currentNickName);

  useEffect(() => {
    if (visible) {
      setValue(currentNickName);
    }
  }, [visible, currentNickName]);

  const trimmed = value.trim();

  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="ویرایش نام کاربری">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '22px' }}>
        <GameText size={18} bold>
          ویرایش نام کاربری
        </GameText>

        <GameTextField
          value={value}
          onChange={(next) => {
            setValue(next);
            onTextChanged();
          }}
          label="نام یا نام مستعار"
          placeholder="نام جدید خود را وارد کنید"
          isError={errorMessage !== null}
          maxLength={50}
          onSubmit={() => {
            if (trimmed.length > 0) onSave(trimmed);
          }}
        />

        {errorMessage ? (
          <GameText size={12} color="var(--game-coral)">
            {errorMessage}
          </GameText>
        ) : null}

        <GameButton
          text="ذخیره تغییرات"
          fullWidth
          disabled={trimmed.length === 0}
          onClick={() => onSave(trimmed)}
        />
        <GameButton
          text="انصراف"
          variant="glass"
          height={46}
          textSize={14}
          fullWidth
          onClick={onDismiss}
        />
      </div>
    </GameModal>
  );
}

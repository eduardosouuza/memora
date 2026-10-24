import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { AccessibilityInfo, Text as RNText } from 'react-native';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderWithTheme, minTouch, flatStyle } from '../test/render';
import { palette, touchTarget } from '../tokens';
import { useTheme } from '../theme/ThemeProvider';
import {
  Button, Card, ConfirmDialog, EmptyState, ErrorState, ListItem, LoadingState, OfflineBanner,
  RecordingIndicator, Screen, SuccessState, Text, TextField, Toast, Toggle,
} from '../index';

let announce: jest.SpiedFunction<typeof AccessibilityInfo.announceForAccessibility>;
beforeEach(() => {
  jest.restoreAllMocks();
  announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});

describe('Text', () => {
  it('títulos têm role header e respeitam fontScale com teto', async () => {
    await renderWithTheme(<><Text variant="title">Memórias</Text><Text>corpo</Text></>);
    expect(screen.getByRole('header', { name: 'Memórias' })).toBeTruthy();
    const body = screen.getByText('corpo');
    expect(body.props.allowFontScaling).toBe(true);
    expect(body.props.maxFontSizeMultiplier).toBe(2);
  });
});

describe('Button', () => {
  it('role, label, alvo de toque e onPress', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Salvar" onPress={onPress} />);
    const btn = screen.getByRole('button', { name: 'Salvar' });
    expect(minTouch(btn)).toBeGreaterThanOrEqual(touchTarget.min);
    await fireEvent.press(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('loading => disabled + busy e não dispara', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Enviar" loading onPress={onPress} />);
    const btn = screen.getByRole('button', { name: 'Enviar' });
    expect(btn).toBeDisabled();
    expect(btn).toBeBusy();
    await fireEvent.press(btn);
    expect(onPress).not.toHaveBeenCalled();
  });
  it('dark mode usa tokens do tema escuro', async () => {
    await renderWithTheme(<Button label="Ok" />, 'dark');
    expect(flatStyle(screen.getByRole('button')).backgroundColor).toBe(palette.dark.primary);
  });
});

describe('Card, ListItem, Screen', () => {
  it('Card pressionável vira botão com alvo mínimo', async () => {
    await renderWithTheme(<Card onPress={() => undefined} accessibilityLabel="Sessão de 12/10"><Text>x</Text></Card>);
    expect(minTouch(screen.getByRole('button', { name: 'Sessão de 12/10' }))).toBeGreaterThanOrEqual(44);
  });
  it('ListItem combina título e subtítulo no rótulo e expõe disabled', async () => {
    await renderWithTheme(<ListItem title="Lista de mercado" subtitle="ontem" onPress={() => undefined} disabled />);
    const item = screen.getByRole('button', { name: 'Lista de mercado, ontem' });
    expect(item).toBeDisabled();
    expect(minTouch(item)).toBeGreaterThanOrEqual(44);
  });
  it('Screen renderiza banner antes do conteúdo', async () => {
    await renderWithTheme(<Screen banner={<OfflineBanner visible />}><Text>conteúdo</Text></Screen>);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('conteúdo')).toBeTruthy();
  });
});

describe('TextField', () => {
  it('label visível, erro anunciado via live region e hint', async () => {
    await renderWithTheme(<TextField label="E-mail" errorText="E-mail inválido" />);
    const input = screen.getByLabelText('E-mail');
    expect(input.props.accessibilityHint).toBe('E-mail inválido');
    expect(screen.getByText('E-mail inválido').props.accessibilityLiveRegion).toBe('polite');
    expect(flatStyle(input).minHeight).toBeGreaterThanOrEqual(44);
  });
  it('não editável => disabled', async () => {
    await renderWithTheme(<TextField label="Nome" editable={false} />);
    expect(screen.getByLabelText('Nome')).toBeDisabled();
  });
});

describe('Estados', () => {
  it('EmptyState com ação', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<EmptyState title="Ainda não há capturas" action={{ label: 'Fazer primeira captura', onPress }} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Fazer primeira captura' }));
    expect(onPress).toHaveBeenCalled();
  });
  it('LoadingState é progressbar busy', async () => {
    await renderWithTheme(<LoadingState label="Procurando nas suas memórias…" />);
    expect(screen.getByRole('progressbar', { name: 'Procurando nas suas memórias…' })).toBeBusy();
  });
  it('ErrorState anuncia e oferece retry', async () => {
    const onRetry = jest.fn();
    await renderWithTheme(<ErrorState description="Sem conexão com o servidor" onRetry={onRetry} />);
    expect(announce).toHaveBeenCalledWith('Algo deu errado. Sem conexão com o servidor');
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(onRetry).toHaveBeenCalled();
  });
  it('SuccessState anuncia o título', async () => {
    await renderWithTheme(<SuccessState title="Exclusão solicitada" />);
    expect(announce).toHaveBeenCalledWith('Exclusão solicitada');
  });
  it('OfflineBanner só aparece quando visível e é alerta', async () => {
    const { rerender } = await renderWithTheme(<OfflineBanner visible={false} />);
    expect(screen.queryByRole('alert')).toBeNull();
    await rerender(<OfflineBanner visible message="Você está offline" />);
    const b = screen.getByRole('alert', { name: 'Você está offline' });
    expect(minTouch({ props: { style: [flatStyle(b), { minWidth: 999 }] } })).toBeGreaterThanOrEqual(44);
  });
});

describe('Toggle', () => {
  it('linha inteira é switch com checked e alterna', async () => {
    const onChange = jest.fn();
    await renderWithTheme(<Toggle label="Apagar áudio após transcrever" value={false} onValueChange={onChange} />);
    const sw = screen.getByRole('switch', { name: 'Apagar áudio após transcrever' });
    expect(sw).not.toBeChecked();
    expect(minTouch({ props: { style: [flatStyle(sw), { minWidth: 999 }] } })).toBeGreaterThanOrEqual(44);
    await fireEvent.press(sw);
    expect(onChange).toHaveBeenCalledWith(true);
  });
  it('disabled não alterna', async () => {
    const onChange = jest.fn();
    await renderWithTheme(<Toggle label="Notificações" value onValueChange={onChange} disabled />);
    const sw = screen.getByRole('switch', { name: 'Notificações' });
    expect(sw).toBeChecked();
    expect(sw).toBeDisabled();
    await fireEvent.press(sw);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Toast', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it('sem ação: anuncia e fecha sozinho após toastDuration', async () => {
    const onDismiss = jest.fn();
    await renderWithTheme(<Toast visible message="Salvo" onDismiss={onDismiss} />);
    expect(announce).toHaveBeenCalledWith('Salvo');
    await act(async () => { jest.advanceTimersByTime(200); });
    expect(screen.getByRole('alert', { name: 'Salvo' })).toBeTruthy();
    await act(async () => { jest.advanceTimersByTime(5000); });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
  it('com ação: não fecha sozinho; ação e fechar são botões >= 44', async () => {
    const onDismiss = jest.fn();
    const onUndo = jest.fn();
    await renderWithTheme(<Toast visible message="Lembrete agendado" onDismiss={onDismiss} action={{ label: 'Desfazer', onPress: onUndo }} />);
    await act(async () => { jest.advanceTimersByTime(60_000); });
    expect(onDismiss).not.toHaveBeenCalled();
    const undo = screen.getByRole('button', { name: 'Desfazer' });
    const close = screen.getByRole('button', { name: 'Fechar aviso' });
    expect(minTouch(undo)).toBeGreaterThanOrEqual(44);
    expect(minTouch(close)).toBeGreaterThanOrEqual(44);
    await fireEvent.press(undo);
    expect(onUndo).toHaveBeenCalled();
    await fireEvent.press(close);
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe('ConfirmDialog', () => {
  it('modal destrutivo: cancelar antes de confirmar, rótulos explícitos', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await renderWithTheme(
      <ConfirmDialog visible title="Excluir sessão?" description="Isso apaga áudio, transcrição e 3 memórias. Não pode ser desfeito."
        confirmLabel="Excluir sessão e derivados" onConfirm={onConfirm} onCancel={onCancel} />,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.props.accessibilityLabel)).toEqual(['Cancelar', 'Excluir sessão e derivados']);
    expect(screen.getByTestId('confirm-dialog-panel').props.accessibilityViewIsModal).toBe(true);
    expect(screen.getByRole('header', { name: 'Excluir sessão?' })).toBeTruthy();
    expect(announce).toHaveBeenCalledWith('Excluir sessão?. Isso apaga áudio, transcrição e 3 memórias. Não pode ser desfeito.');
    for (const b of buttons) expect(minTouch(b)).toBeGreaterThanOrEqual(44);
    await fireEvent.press(buttons[1]!);
    expect(onConfirm).toHaveBeenCalled();
    await fireEvent.press(buttons[0]!);
    expect(onCancel).toHaveBeenCalled();
  });
  it('loading bloqueia cancelar e marca confirmar como busy', async () => {
    await renderWithTheme(<ConfirmDialog visible loading title="t" description="d" confirmLabel="Excluir conta" onConfirm={() => undefined} onCancel={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Excluir conta' })).toBeBusy();
  });
  it('invisível não renderiza', async () => {
    await renderWithTheme(<ConfirmDialog visible={false} title="t" description="d" confirmLabel="x" onConfirm={() => undefined} onCancel={() => undefined} />);
    expect(screen.queryByText('t')).toBeNull();
  });
});

describe('RecordingIndicator', () => {
  it('gravando: rótulo com tempo, live region, alvo mínimo, cor de gravação', async () => {
    await renderWithTheme(<RecordingIndicator status="recording" elapsedMs={65_000} />);
    const el = screen.getByLabelText('Gravando, 01:05');
    expect(el.props.accessibilityLiveRegion).toBe('polite');
    expect(flatStyle(el).minHeight).toBeGreaterThanOrEqual(44);
    expect(flatStyle(el).backgroundColor).toBe(palette.light.recording);
    expect(screen.getByText('Gravando · 01:05')).toBeTruthy();
  });
  it('pausado: texto explícito (não só cor)', async () => {
    await renderWithTheme(<RecordingIndicator status="paused" elapsedMs={3_725_000} />, 'dark');
    expect(screen.getByLabelText('Gravação pausada, 1:02:05')).toBeTruthy();
  });
});

describe('reduce motion', () => {
  function Probe() {
    const t = useTheme();
    return <RNText>{`${String(t.reduceMotion)}:${t.duration('normal')}`}</RNText>;
  }
  it('ativo zera durações e ConfirmDialog usa animationType none', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await renderWithTheme(<><Probe /><ConfirmDialog visible title="t" description="d" confirmLabel="x" onConfirm={() => undefined} onCancel={() => undefined} /></>);
    await waitFor(() => expect(screen.getByText('true:0')).toBeTruthy());
    expect(screen.getByTestId('confirm-dialog').props.animationType).toBe('none');
  });
  it('desligado mantém duração e animação fade', async () => {
    await renderWithTheme(<><Probe /><ConfirmDialog visible title="t" description="d" confirmLabel="x" onConfirm={() => undefined} onCancel={() => undefined} /></>);
    await waitFor(() => expect(screen.getByText('false:250')).toBeTruthy());
    expect(screen.getByTestId('confirm-dialog').props.animationType).toBe('fade');
  });
  it('reage a reduceMotionChanged', async () => {
    let listener: ((v: boolean) => void) | undefined;
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((_e: string, cb: (v: boolean) => void) => {
      listener = cb;
      return { remove: () => undefined };
    }) as never);
    await renderWithTheme(<Probe />);
    await waitFor(() => expect(screen.getByText('false:250')).toBeTruthy());
    await act(async () => listener?.(true));
    expect(screen.getByText('true:0')).toBeTruthy();
  });
});

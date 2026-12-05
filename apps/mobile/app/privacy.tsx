import { View } from 'react-native';
import { useAppColors } from '../src/design';
import { AppScreen, Panel, T, ui } from '../src/experience/ui';
import { Icon } from '../src/experience/Icon';
const topics = [
  { title: 'Você dá o primeiro passo.', body: 'O microfone só é solicitado na captura. Antes de gravar uma conversa, avise as outras pessoas e obtenha a concordância delas.' },
  { title: 'Gravação sempre visível.', body: 'No app nativo, você pode pausar e parar. Uma sessão iniciada pode continuar com a tela bloqueada, sujeita às permissões e interrupções do sistema. Não há captura de chamadas nem gravação oculta.' },
  { title: 'O que fica neste aparelho.', body: 'O app nativo salva o áudio e a fila localmente até confirmar o envio ao servidor. Cada gravação é vinculada à conta que iniciou a sessão. Áudios antigos sem conta vinculada não são enviados automaticamente. As preferências visuais também ficam neste aparelho.' },
  { title: 'Sua conta.', body: 'Cadastro, login e recuperação de senha usam Firebase Authentication. A API verifica a identidade antes de acessar seus dados. Nesta versão, reiniciar o app exige novo login; a fila de áudio permanece no aparelho.' },
  { title: 'Exemplos separados da sua vida.', body: 'As memórias da demonstração são fictícias. Perguntas são buscadas localmente nesses exemplos e não são enviadas a uma IA. Favoritos, marcações de tarefas e conversas de exemplo duram apenas nesta sessão.' },
  { title: 'Controles ainda em desenvolvimento.', body: 'Exportação de dados, exclusão de conta e retenção configurável ainda não estão disponíveis nesta versão. Não são controles ativos na demonstração.' },
];
export default function Privacy() {
  const c = useAppColors();
  return <AppScreen title="Sua memória. Seu controle." eyebrow="PRIVACIDADE" back><View style={{ alignItems: 'center', paddingVertical: 20 }}><View style={[ui.emptyIcon, { width: 100, height: 100, borderRadius: 34, backgroundColor: c.surface }]}><Icon name="shield" color={c.primary} size={46} /></View></View>{topics.map((topic, index) => <Panel key={topic.title}><T muted style={ui.eyebrow}>0{index + 1}</T><T title style={{ fontSize: 21, lineHeight: 28 }}>{topic.title}</T><T muted>{topic.body}</T></Panel>)}<T muted style={{ fontSize: 12 }}>Informações sobre a versão atual. Este resumo não substitui uma política de privacidade de lançamento.</T></AppScreen>;
}

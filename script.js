// ====================== MODELO ======================
class Atividade {
    constructor({
        id = null,
        nome = '',
        escola = '',
        anoEscolar = '',
        unidade = '',
        materia = '',
        data = '',
        questoes = '',
        respostaTexto = '',
        fontes = '',
        imagemUrl = '',
        criadoEm = null
    }) {
        this.id = id || Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
        this.nome = nome.trim();
        this.escola = escola.trim();
        this.anoEscolar = anoEscolar.trim();
        this.unidade = unidade;
        this.materia = materia.trim();
        this.data = data;
        this.questoes = questoes.trim();
        this.respostaTexto = respostaTexto.trim();
        this.fontes = fontes.trim();
        this.imagemUrl = imagemUrl.trim();
        this.criadoEm = criadoEm || new Date().toISOString();
    }

    get dataFormatada() {
        if (!this.data) return '';
        const partes = this.data.split('-');
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    get listaFontes() {
        if (!this.fontes) return [];
        return this.fontes.split(',').map(f => f.trim()).filter(f => f.length > 0);
    }

    get listaQuestoes() {
        if (!this.questoes) return [];
        return this.questoes.split('\n').map(q => q.trim()).filter(q => q.length > 0);
    }

    get temResposta() {
        return this.respostaTexto && this.respostaTexto.length > 0;
    }

    get textoCompleto() {
        return [
            this.nome,
            this.escola,
            this.anoEscolar,
            this.unidade,
            this.materia,
            this.data,
            this.questoes,
            this.respostaTexto,
            this.fontes
        ].join(' ').toLowerCase();
    }
}

// ====================== REPOSITÓRIO ======================
const STORAGE_KEY = 'atividades_escolares_admin';
const JSON_URL = 'atividades.json';

async function carregarAtividades() {
    console.log('🔍 ADMIN: Carregando atividades...');
    
    try {
        console.log(`📂 ADMIN: Tentando carregar: ${JSON_URL}`);
        const response = await fetch(JSON_URL + '?t=' + Date.now());
        
        console.log(`📊 ADMIN: Status: ${response.status}`);
        
        if (response.ok) {
            const dados = await response.json();
            console.log(`📄 ADMIN: JSON recebido:`, dados);
            
            if (Array.isArray(dados) && dados.length > 0) {
                console.log(`✅ ADMIN: JSON carregado! ${dados.length} atividades`);
                localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
                return dados.map(item => new Atividade(item));
            } else {
                console.log('⚠️ ADMIN: JSON vazio ou não é um array');
            }
        }
    } catch (error) {
        console.error('❌ ADMIN: Erro ao carregar JSON:', error.message);
    }

    try {
        const dadosLocal = localStorage.getItem(STORAGE_KEY);
        if (dadosLocal) {
            const parsed = JSON.parse(dadosLocal);
            if (parsed && parsed.length > 0) {
                console.log(`📂 ADMIN: Carregado do localStorage: ${parsed.length} atividades`);
                return parsed.map(item => new Atividade(item));
            }
        }
    } catch (e) {
        console.warn('⚠️ ADMIN: Erro ao ler localStorage:', e);
    }

    console.log('📂 ADMIN: Criando dados de exemplo...');
    const exemplos = [
        {
            id: 'admin_exemplo1',
            nome: 'Exemplo Admin - Matemática',
            escola: 'Escola Municipal Exemplo',
            anoEscolar: '5º Ano',
            unidade: '1ª Unidade',
            materia: 'Matemática',
            data: new Date().toISOString().split('T')[0],
            questoes: '1. Exemplo de questão 1?\n2. Exemplo de questão 2?',
            respostaTexto: '1. Resposta da questão 1\n2. Resposta da questão 2',
            fontes: '',
            imagemUrl: '',
            criadoEm: new Date().toISOString()
        }
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(exemplos));
    return exemplos.map(item => new Atividade(item));
}

function salvarCache(atividades) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(atividades));
        console.log(`💾 ADMIN: ${atividades.length} atividades salvas no cache`);
    } catch (e) {
        console.error('Erro ao salvar cache:', e);
    }
}

// ====================== PROCESSAR IMAGENS NO TEXTO ======================

function processarImagensNoTexto(texto) {
    if (!texto) return '';
    
    const linhas = texto.split('\n');
    let resultado = '';
    let dentroImagem = false;
    let imagemAtual = '';
    let textoAtual = '';
    let bufferTexto = '';
    
    for (let i = 0; i < linhas.length; i++) {
        const linha = linhas[i].trim();
        
        // Verificar se a linha é uma imagem
        const isImagem = /^imagens\/.+\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(linha) || 
                         /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)/i.test(linha);
        
        if (isImagem) {
            // Se tinha texto acumulado, adicionar como parágrafo
            if (bufferTexto.trim()) {
                resultado += `<p>${escapeHtml(bufferTexto.trim()).replace(/\n/g, '<br>')}</p>`;
                bufferTexto = '';
            }
            
            // Se já estava processando uma imagem, fechar o grupo anterior
            if (dentroImagem) {
                resultado += fecharGrupoImagem(imagemAtual, textoAtual);
                imagemAtual = '';
                textoAtual = '';
            }
            imagemAtual = linha;
            dentroImagem = true;
        } else if (linha.startsWith('(') && linha.endsWith(')') && dentroImagem) {
            // Texto entre parênteses é legenda da imagem
            textoAtual = linha.substring(1, linha.length - 1);
        } else if (linha === '' && dentroImagem) {
            // Linha vazia dentro do grupo - ignorar
            continue;
        } else if (linha === '') {
            // Linha vazia - adicionar quebra
            if (bufferTexto.trim()) {
                resultado += `<p>${escapeHtml(bufferTexto.trim()).replace(/\n/g, '<br>')}</p>`;
                bufferTexto = '';
            }
            resultado += `<br>`;
        } else {
            // Texto normal - acumular no buffer
            if (dentroImagem) {
                // Se tinha uma imagem e agora tem texto, fechar o grupo
                resultado += fecharGrupoImagem(imagemAtual, textoAtual);
                imagemAtual = '';
                textoAtual = '';
                dentroImagem = false;
                bufferTexto = linha;
            } else {
                bufferTexto += (bufferTexto ? '\n' : '') + linha;
            }
        }
    }
    
    // Fechar o último grupo se houver
    if (dentroImagem) {
        resultado += fecharGrupoImagem(imagemAtual, textoAtual);
    }
    
    // Adicionar qualquer texto restante no buffer
    if (bufferTexto.trim()) {
        resultado += `<p>${escapeHtml(bufferTexto.trim()).replace(/\n/g, '<br>')}</p>`;
    }
    
    return resultado;
}

function fecharGrupoImagem(caminhoImagem, legenda) {
    let html = `<div class="conteudo-imagem">`;
    html += `<img src="${escapeHtml(caminhoImagem)}" alt="Imagem" loading="lazy" onerror="this.style.display='none'" />`;
    if (legenda) {
        html += `<p class="legenda-imagem">${escapeHtml(legenda)}</p>`;
    }
    html += `</div>`;
    return html;
}

function escapeHtml(texto) {
    if (!texto) return '';
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}

// ====================== PROCESSAR QUESTÕES COM QUEBRAS DE LINHA ======================

function processarQuestoes(questoesArray) {
    if (!questoesArray || questoesArray.length === 0) {
        return '<p style="color:#95a5a6;">Nenhuma questão cadastrada.</p>';
    }

    let html = `<div class="questoes-lista">`;
    let numeroAtual = 0;
    let dentroQuestao = false;
    let conteudoQuestao = [];

    // Juntar todas as linhas em um único texto
    const textoCompleto = questoesArray.join('\n');
    const linhas = textoCompleto.split('\n');

    for (let i = 0; i < linhas.length; i++) {
        const linha = linhas[i].trim();
        
        // Verificar se é uma nova questão (começa com número + ponto)
        const matchNumero = linha.match(/^(\d+)\.\s*/);
        
        if (matchNumero) {
            // Salvar a questão anterior
            if (dentroQuestao && conteudoQuestao.length > 0) {
                html += montarQuestao(numeroAtual, conteudoQuestao);
            }
            
            // Iniciar nova questão
            numeroAtual = parseInt(matchNumero[1]);
            const textoInicial = linha.replace(/^\d+\.\s*/, '');
            conteudoQuestao = [textoInicial];
            dentroQuestao = true;
        } else if (linha === '' && dentroQuestao) {
            // Linha vazia dentro da questão - manter como espaço
            conteudoQuestao.push('');
        } else if (linha !== '' && dentroQuestao) {
            // Conteúdo da questão
            conteudoQuestao.push(linha);
        } else if (linha !== '') {
            // Texto solto - criar como questão sem número
            if (dentroQuestao && conteudoQuestao.length > 0) {
                html += montarQuestao(numeroAtual, conteudoQuestao);
            }
            conteudoQuestao = [linha];
            numeroAtual = (numeroAtual || 0) + 1;
            dentroQuestao = true;
        }
    }

    // Salvar a última questão
    if (dentroQuestao && conteudoQuestao.length > 0) {
        html += montarQuestao(numeroAtual, conteudoQuestao);
    }

    html += `</div>`;
    return html;
}

function montarQuestao(numero, conteudo) {
    // Juntar o conteúdo com quebras de linha
    const textoCompleto = conteudo.join('\n');
    
    // Processar imagens no texto
    const conteudoProcessado = processarImagensNoTexto(textoCompleto);
    
    return `
        <div class="questao-item">
            <span class="questao-numero">${numero}.</span>
            <div class="questao-conteudo">${conteudoProcessado}</div>
        </div>
    `;
}

// ====================== GERENCIADOR GLOBAL ======================
let atividades = [];
let termoBusca = '';
let filtros = {
    escola: '',
    ano: '',
    unidade: '',
    materia: '',
    data: ''
};

// ====================== FUNÇÕES DE RENDERIZAÇÃO ======================

function renderizarCardsSomenteLeitura(atividadesFiltradas) {
    if (!atividadesFiltradas || atividadesFiltradas.length === 0) {
        return `
            <div class="sem-atividades">
                📭 Nenhuma atividade encontrada.<br>
                <span style="font-size:0.9rem; color:#95a5a6;">
                    ${atividades.length === 0 ? 'Nenhuma atividade cadastrada ainda.' : 'Tente ajustar os filtros ou a pesquisa.'}
                </span>
            </div>
        `;
    }

    const ordenadas = [...atividadesFiltradas].sort((a, b) => {
        return new Date(b.criadoEm) - new Date(a.criadoEm);
    });

    return ordenadas.map(atv => criarCardSomenteLeitura(atv)).join('');
}

function criarCardSomenteLeitura(atv) {
    const fontesHtml = atv.listaFontes.length > 0
        ? `<div class="card-fontes">🔗 ${atv.listaFontes.map(f => `<a href="${f}" target="_blank">${f}</a>`).join(' | ')}</div>`
        : '';

    const imagemHtml = atv.imagemUrl
        ? `<div class="card-imagem"><img src="${atv.imagemUrl}" alt="Imagem da atividade" loading="lazy" onerror="this.style.display='none'" /></div>`
        : '';

    const questoesPreview = atv.listaQuestoes.length > 0 
        ? `<div class="questoes-preview">📋 ${atv.listaQuestoes.length} questão(ões)</div>`
        : '';

    const nomeDestacado = termoBusca && termoBusca.length > 2
        ? destacarTexto(atv.nome || atv.materia, termoBusca)
        : escapeHtml(atv.nome || atv.materia);

    return `
        <div class="card-atividade card-clicavel" data-id="${atv.id}" onclick="abrirDetalhes('${atv.id}')">
            <div class="card-header">
                <h3>${nomeDestacado}</h3>
                <span class="tag tag-data">📆 ${atv.dataFormatada}</span>
            </div>
            <div class="card-tags">
                <span class="tag tag-escola">🏫 ${escapeHtml(atv.escola)}</span>
                <span class="tag tag-ano">📖 ${escapeHtml(atv.anoEscolar)}</span>
                <span class="tag tag-unidade">📅 ${escapeHtml(atv.unidade)}</span>
                <span class="tag tag-materia">📘 ${escapeHtml(atv.materia)}</span>
            </div>
            ${questoesPreview}
            ${fontesHtml}
            ${imagemHtml}
            <div style="margin-top: 10px; font-size:0.85rem; color:#3498db;">👆 Clique para ver detalhes</div>
        </div>
    `;
}

function renderizarCardsComAcao(atividadesFiltradas) {
    if (!atividadesFiltradas || atividadesFiltradas.length === 0) {
        return `
            <div class="sem-atividades">
                📭 Nenhuma atividade cadastrada.<br>
                <span style="font-size:0.9rem; color:#95a5a6;">
                    Clique em "Adicionar" para começar!
                </span>
            </div>
        `;
    }

    const ordenadas = [...atividadesFiltradas].sort((a, b) => {
        return new Date(b.criadoEm) - new Date(a.criadoEm);
    });

    return ordenadas.map(atv => criarCardComAcao(atv)).join('');
}

function criarCardComAcao(atv) {
    const fontesHtml = atv.listaFontes.length > 0
        ? `<div class="card-fontes">🔗 ${atv.listaFontes.map(f => `<a href="${f}" target="_blank">${f}</a>`).join(' | ')}</div>`
        : '';

    const imagemHtml = atv.imagemUrl
        ? `<div class="card-imagem"><img src="${atv.imagemUrl}" alt="Imagem da atividade" loading="lazy" onerror="this.style.display='none'" /></div>`
        : '';

    const questoesPreview = atv.listaQuestoes.length > 0 
        ? `<div class="questoes-preview"><strong>Questões:</strong> ${atv.listaQuestoes.length} perguntas</div>`
        : '';

    return `
        <div class="card-atividade" data-id="${atv.id}">
            <div class="card-header">
                <h3>${escapeHtml(atv.nome || atv.materia)}</h3>
                <span class="tag tag-data">📆 ${atv.dataFormatada}</span>
            </div>
            <div class="card-tags">
                <span class="tag tag-escola">🏫 ${escapeHtml(atv.escola)}</span>
                <span class="tag tag-ano">📖 ${escapeHtml(atv.anoEscolar)}</span>
                <span class="tag tag-unidade">📅 ${escapeHtml(atv.unidade)}</span>
                <span class="tag tag-materia">📘 ${escapeHtml(atv.materia)}</span>
            </div>
            ${questoesPreview}
            ${fontesHtml}
            ${imagemHtml}
            <div class="card-acoes">
                <button class="btn-editar-admin" data-id="${atv.id}">✏️ Editar</button>
                <button class="btn-excluir-admin" data-id="${atv.id}">🗑️ Excluir</button>
            </div>
        </div>
    `;
}

function destacarTexto(texto, termo) {
    if (!texto || !termo) return escapeHtml(texto);
    const regex = new RegExp(`(${termo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return escapeHtml(texto).replace(regex, '<mark class="destaque">$1</mark>');
}

function atualizarContadores() {
    const total = atividades.length;
    const contadorEl = document.getElementById('contadorAtividades');
    if (contadorEl) contadorEl.textContent = `${total} ${total === 1 ? 'atividade' : 'atividades'}`;
    
    const statusEl = document.getElementById('statusConexao');
    if (statusEl) statusEl.textContent = `📚 ${total} atividades disponíveis`;
    
    const totalAdmin = document.getElementById('totalAdmin');
    if (totalAdmin) totalAdmin.textContent = total;
}

// ====================== FILTROS E PESQUISA ======================

function filtrarAtividades() {
    return atividades.filter(atv => {
        let matchBusca = true;
        if (termoBusca && termoBusca.length > 0) {
            const termo = termoBusca.toLowerCase().trim();
            matchBusca = atv.textoCompleto.includes(termo);
        }
        
        const matchEscola = atv.escola.toLowerCase().includes(filtros.escola.toLowerCase());
        const matchAno = atv.anoEscolar.toLowerCase().includes(filtros.ano.toLowerCase());
        const matchUnidade = filtros.unidade === '' || atv.unidade === filtros.unidade;
        const matchMateria = atv.materia.toLowerCase().includes(filtros.materia.toLowerCase());
        const matchData = filtros.data === '' || atv.data === filtros.data;
        
        return matchBusca && matchEscola && matchAno && matchUnidade && matchMateria && matchData;
    });
}

// ====================== VISUALIZAÇÃO DE DETALHES ======================

function abrirDetalhes(id) {
    const atv = atividades.find(a => a.id === id);
    if (!atv) return;

    const modal = document.getElementById('modalDetalhes');
    const conteudo = document.getElementById('conteudoDetalhes');

    // Processar questões com quebras de linha e imagens
    const questoesHtml = atv.listaQuestoes.length > 0
        ? `<div class="detalhes-questoes">
            <h4>📋 Questões</h4>
            ${processarQuestoes(atv.listaQuestoes)}
           </div>`
        : '<p style="color:#95a5a6;">Nenhuma questão cadastrada.</p>';

    const respostaCensurada = atv.temResposta 
        ? '🔒 Clique para revelar a resposta' 
        : 'Sem resposta cadastrada.';

    // Processar resposta com imagens e quebras de linha
    const respostaProcessada = atv.temResposta 
        ? processarImagensNoTexto(atv.respostaTexto)
        : '';

    conteudo.innerHTML = `
        <div class="detalhes-header">
            <h2>${escapeHtml(atv.nome || atv.materia)}</h2>
            <div class="detalhes-tags">
                <span class="tag tag-escola">🏫 ${escapeHtml(atv.escola)}</span>
                <span class="tag tag-ano">📖 ${escapeHtml(atv.anoEscolar)}</span>
                <span class="tag tag-unidade">📅 ${escapeHtml(atv.unidade)}</span>
                <span class="tag tag-materia">📘 ${escapeHtml(atv.materia)}</span>
                <span class="tag tag-data">📆 ${atv.dataFormatada}</span>
            </div>
        </div>

        ${questoesHtml}

        <div class="detalhes-resposta">
            <h4>🔒 Resposta</h4>
            <div class="resposta-censurada" id="respostaCensurada" onclick="revelarResposta('${atv.id}')">
                ${respostaCensurada}
            </div>
            <div class="resposta-revelada" id="respostaRevelada" style="display:none;">
                ${respostaProcessada}
            </div>
        </div>

        ${atv.listaFontes.length > 0 ? `
            <div class="detalhes-fontes">
                <h4>🔗 Fontes</h4>
                ${atv.listaFontes.map(f => `<a href="${f}" target="_blank">${f}</a>`).join('<br>')}
            </div>
        ` : ''}

        ${atv.imagemUrl ? `
            <div class="detalhes-imagem">
                <img src="${atv.imagemUrl}" alt="Imagem da atividade" loading="lazy" onerror="this.style.display='none'" />
            </div>
        ` : ''}
    `;

    const censurada = document.getElementById('respostaCensurada');
    const revelada = document.getElementById('respostaRevelada');
    if (censurada && revelada) {
        censurada.style.display = atv.temResposta ? 'block' : 'none';
        revelada.style.display = 'none';
        if (!atv.temResposta) {
            censurada.textContent = 'Sem resposta cadastrada.';
            censurada.style.cursor = 'default';
            censurada.onclick = null;
        }
    }

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function revelarResposta(id) {
    const atv = atividades.find(a => a.id === id);
    if (!atv || !atv.temResposta) return;

    const censurada = document.getElementById('respostaCensurada');
    const revelada = document.getElementById('respostaRevelada');
    if (censurada && revelada) {
        censurada.style.display = 'none';
        revelada.style.display = 'block';
    }
}

function fecharDetalhes() {
    const modal = document.getElementById('modalDetalhes');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

// ====================== EXPORTAR E IMPORTAR (FUNÇÕES GLOBAIS) ======================

window.exportarJSON = function() {
    if (atividades.length === 0) {
        alert('Nenhuma atividade para exportar.');
        return;
    }
    const jsonStr = JSON.stringify(atividades, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dataAtual = new Date().toISOString().split('T')[0];
    a.download = `atividades_${dataAtual}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

window.importarJSON = function(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const dados = JSON.parse(e.target.result);
            if (!Array.isArray(dados)) {
                throw new Error('O arquivo deve conter um array de atividades.');
            }

            const novasAtividades = dados.map(item => new Atividade(item));
            
            if (novasAtividades.length === 0) {
                alert('O arquivo não contém atividades válidas.');
                return;
            }

            const confirmar = confirm(
                `Deseja substituir as ${atividades.length} atividades atuais por ${novasAtividades.length} atividades do arquivo?\n` +
                `(Clique em "Cancelar" para descartar a importação.)`
            );

            if (confirmar) {
                atividades = novasAtividades;
                salvarCache(atividades);
                location.reload();
            }
        } catch (error) {
            alert(`❌ Erro ao importar JSON: ${error.message}`);
        }
    };
    reader.readAsText(file);
};

// ====================== INICIALIZAÇÃO ======================

// Inicializar e EXPOR para o admin-script.js
(async function init() {
    console.log('🚀 ADMIN: Inicializando...');
    
    atividades = await carregarAtividades();
    console.log(`📊 ADMIN: ${atividades.length} atividades carregadas`);
    
    // Configurar modal de detalhes
    const modalDetalhes = document.getElementById('modalDetalhes');
    const btnFecharDetalhes = document.getElementById('btnFecharDetalhes');
    
    if (btnFecharDetalhes) {
        btnFecharDetalhes.addEventListener('click', fecharDetalhes);
    }
    
    if (modalDetalhes) {
        modalDetalhes.addEventListener('click', (e) => {
            if (e.target === modalDetalhes) fecharDetalhes();
        });
    }
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalDetalhes && modalDetalhes.classList.contains('active')) {
            fecharDetalhes();
        }
    });

    // Configurar index (se existir)
    const listaIndex = document.getElementById('listaAtividades');
    if (listaIndex) {
        const searchInput = document.getElementById('searchInput');
        const btnSearch = document.getElementById('btnSearch');
        const painelFiltros = document.getElementById('painelFiltros');
        const btnToggle = document.getElementById('btnToggleFiltros');
        const filtroEscola = document.getElementById('filtroEscola');
        const filtroAno = document.getElementById('filtroAno');
        const filtroUnidade = document.getElementById('filtroUnidade');
        const filtroMateria = document.getElementById('filtroMateria');
        const filtroData = document.getElementById('filtroData');
        const btnLimpar = document.getElementById('btnLimparFiltros');

        function renderizarIndex() {
            const filtradas = filtrarAtividades();
            listaIndex.innerHTML = renderizarCardsSomenteLeitura(filtradas);
            atualizarContadores();
        }

        function atualizarFiltrosIndex() {
            filtros.escola = filtroEscola ? filtroEscola.value : '';
            filtros.ano = filtroAno ? filtroAno.value : '';
            filtros.unidade = filtroUnidade ? filtroUnidade.value : '';
            filtros.materia = filtroMateria ? filtroMateria.value : '';
            filtros.data = filtroData ? filtroData.value : '';
            renderizarIndex();
        }

        if (searchInput) {
            searchInput.addEventListener('keyup', (e) => {
                if (e.key === 'Enter') {
                    termoBusca = searchInput.value.trim();
                    renderizarIndex();
                }
                clearTimeout(searchInput._timer);
                searchInput._timer = setTimeout(() => {
                    termoBusca = searchInput.value.trim();
                    renderizarIndex();
                }, 300);
            });
        }

        if (btnSearch) {
            btnSearch.addEventListener('click', () => {
                termoBusca = searchInput.value.trim();
                renderizarIndex();
            });
        }

        if (btnToggle) {
            btnToggle.addEventListener('click', () => {
                painelFiltros.classList.toggle('aberto');
                btnToggle.textContent = painelFiltros.classList.contains('aberto') ? '🔼 Filtros' : '🔽 Filtros';
            });
        }

        if (filtroEscola) filtroEscola.addEventListener('input', atualizarFiltrosIndex);
        if (filtroAno) filtroAno.addEventListener('input', atualizarFiltrosIndex);
        if (filtroUnidade) filtroUnidade.addEventListener('change', atualizarFiltrosIndex);
        if (filtroMateria) filtroMateria.addEventListener('input', atualizarFiltrosIndex);
        if (filtroData) filtroData.addEventListener('change', atualizarFiltrosIndex);

        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                if (filtroEscola) filtroEscola.value = '';
                if (filtroAno) filtroAno.value = '';
                if (filtroUnidade) filtroUnidade.value = '';
                if (filtroMateria) filtroMateria.value = '';
                if (filtroData) filtroData.value = '';
                atualizarFiltrosIndex();
            });
        }

        renderizarIndex();
    }

    // 🔥 FORÇAR RENDERIZAÇÃO DO ADMIN (LISTA)
    const listaAdmin = document.getElementById('listaAdmin');
    if (listaAdmin) {
        console.log('🔄 ADMIN: Renderizando lista do admin...');
        const filtradas = filtrarAtividades();
        listaAdmin.innerHTML = renderizarCardsComAcao(filtradas);
        atualizarContadores();
        console.log(`✅ ADMIN: ${filtradas.length} atividades renderizadas no admin`);
    }

    console.log('📚 ADMIN: Sistema carregado!');
    console.log(`📊 ADMIN: ${atividades.length} atividades sendo gerenciadas.`);
})();
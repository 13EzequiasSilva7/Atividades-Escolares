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
}

// ====================== REPOSITÓRIO ======================
const STORAGE_KEY = 'atividades_escolares';
const JSON_URL = 'atividades.json'; // Caminho relativo no GitHub Pages

// Carregar atividades: primeiro do localStorage (se houver), depois do JSON
function carregarAtividades() {
    return new Promise((resolve) => {
        // Verificar se há dados no localStorage
        const dadosLocal = localStorage.getItem(STORAGE_KEY);
        if (dadosLocal) {
            try {
                const parsed = JSON.parse(dadosLocal);
                if (parsed && parsed.length > 0) {
                    console.log('📂 Carregado do localStorage');
                    resolve(parsed.map(item => new Atividade(item)));
                    return;
                }
            } catch (e) {}
        }

        // Se não tiver no localStorage, carregar do JSON
        console.log('📂 Carregando do atividades.json...');
        fetch(JSON_URL)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Arquivo JSON não encontrado');
                }
                return response.json();
            })
            .then(dados => {
                if (Array.isArray(dados) && dados.length > 0) {
                    console.log('✅ JSON carregado com sucesso!');
                    // Salvar no localStorage para cache
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
                    resolve(dados.map(item => new Atividade(item)));
                } else {
                    resolve([]);
                }
            })
            .catch(error => {
                console.log('ℹ️ Nenhum JSON encontrado. Começando vazio.');
                resolve([]);
            });
    });
}

function salvarAtividades(atividades) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(atividades));
        atualizarContadores();
    } catch (e) {
        console.error('Erro ao salvar atividades:', e);
        alert('Erro ao salvar os dados. Verifique o espaço disponível no navegador.');
    }
}

// ====================== GERENCIADOR ======================
let atividades = [];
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
                    ${atividades.length === 0 ? 'Acesse a página de Administração para adicionar atividades.' : 'Tente ajustar os filtros.'}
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

    return `
        <div class="card-atividade card-clicavel" data-id="${atv.id}" onclick="abrirDetalhes('${atv.id}')">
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

function escapeHtml(texto) {
    if (!texto) return '';
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}

function atualizarContadores() {
    const total = atividades.length;
    const contadorEl = document.getElementById('contadorAtividades');
    if (contadorEl) contadorEl.textContent = `${total} ${total === 1 ? 'atividade' : 'atividades'}`;
    
    const statusEl = document.getElementById('statusConexao');
    if (statusEl) statusEl.textContent = `💾 ${total} atividades salvas localmente`;
    
    const totalAdmin = document.getElementById('totalAdmin');
    if (totalAdmin) totalAdmin.textContent = total;
}

// ====================== FUNÇÕES DE FILTRO ======================
function aplicarFiltros(atividadesParaFiltrar) {
    return atividadesParaFiltrar.filter(atv => {
        const matchEscola = atv.escola.toLowerCase().includes(filtros.escola.toLowerCase());
        const matchAno = atv.anoEscolar.toLowerCase().includes(filtros.ano.toLowerCase());
        const matchUnidade = filtros.unidade === '' || atv.unidade === filtros.unidade;
        const matchMateria = atv.materia.toLowerCase().includes(filtros.materia.toLowerCase());
        const matchData = filtros.data === '' || atv.data === filtros.data;
        return matchEscola && matchAno && matchUnidade && matchMateria && matchData;
    });
}

// ====================== VISUALIZAÇÃO DE DETALHES ======================
function abrirDetalhes(id) {
    const atv = atividades.find(a => a.id === id);
    if (!atv) return;

    const modal = document.getElementById('modalDetalhes');
    const conteudo = document.getElementById('conteudoDetalhes');

    const questoesHtml = atv.listaQuestoes.length > 0
        ? `<div class="detalhes-questoes">
            <h4>📋 Questões</h4>
            <ol>
                ${atv.listaQuestoes.map(q => `<li>${escapeHtml(q)}</li>`).join('')}
            </ol>
           </div>`
        : '<p style="color:#95a5a6;">Nenhuma questão cadastrada.</p>';

    const respostaCensurada = atv.temResposta 
        ? '🔒 Clique para revelar a resposta' 
        : 'Sem resposta cadastrada.';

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
                ${escapeHtml(atv.respostaTexto)}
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

// ====================== EXPORTAR / IMPORTAR JSON ======================
function exportarJSON() {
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
}

function importarJSON(file) {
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
                salvarAtividades(atividades);
                location.reload();
            }
        } catch (error) {
            alert(`❌ Erro ao importar JSON: ${error.message}`);
        }
    };
    reader.readAsText(file);
}

// ====================== INICIALIZAÇÃO ======================
document.addEventListener('DOMContentLoaded', async () => {
    // Carregar atividades
    atividades = await carregarAtividades();
    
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

    // Configurar filtros do index
    const listaIndex = document.getElementById('listaAtividades');
    if (listaIndex) {
        const painelFiltros = document.getElementById('painelFiltros');
        const btnToggle = document.getElementById('btnToggleFiltros');
        const filtroEscola = document.getElementById('filtroEscola');
        const filtroAno = document.getElementById('filtroAno');
        const filtroUnidade = document.getElementById('filtroUnidade');
        const filtroMateria = document.getElementById('filtroMateria');
        const filtroData = document.getElementById('filtroData');
        const btnLimpar = document.getElementById('btnLimparFiltros');

        function renderizarIndex() {
            const filtradas = aplicarFiltros(atividades);
            listaIndex.innerHTML = renderizarCardsSomenteLeitura(filtradas);
            atualizarContadores();
        }

        function atualizarFiltrosIndex() {
            filtros.escola = filtroEscola.value;
            filtros.ano = filtroAno.value;
            filtros.unidade = filtroUnidade.value;
            filtros.materia = filtroMateria.value;
            filtros.data = filtroData.value;
            renderizarIndex();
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
                filtroEscola.value = '';
                filtroAno.value = '';
                filtroUnidade.value = '';
                filtroMateria.value = '';
                filtroData.value = '';
                atualizarFiltrosIndex();
            });
        }

        renderizarIndex();
    }

    console.log('📚 Sistema de Atividades Escolares carregado!');
    console.log(`📊 ${atividades.length} atividades carregadas.`);
    console.log('💾 Os dados estão salvos no localStorage do navegador.');
    console.log('📥 Use "Exportar JSON" para fazer backup dos dados.');
});
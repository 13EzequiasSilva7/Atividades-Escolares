// ====================== ADMIN - LÓGICA COMPLETA ======================

document.addEventListener('DOMContentLoaded', () => {
    // Elementos do admin
    const listaAdmin = document.getElementById('listaAdmin');
    const modal = document.getElementById('modalAtividadeAdmin');
    const btnAbrir = document.getElementById('btnAbrirModalAdmin');
    const btnFechar = document.getElementById('btnFecharModalAdmin');
    const modalTitulo = document.getElementById('modalTituloAdmin');
    const form = document.getElementById('formAtividadeAdmin');
    const idEdicao = document.getElementById('idEdicaoAdmin');
    const inputNome = document.getElementById('nomeAtividadeAdmin');
    const inputEscola = document.getElementById('escolaAdmin');
    const inputAno = document.getElementById('anoEscolarAdmin');
    const selectUnidade = document.getElementById('unidadeAdmin');
    const inputMateria = document.getElementById('materiaAdmin');
    const inputData = document.getElementById('dataAtividadeAdmin');
    const textQuestoes = document.getElementById('questoesAdmin');
    const textResposta = document.getElementById('respostaTextoAdmin');
    const inputFontes = document.getElementById('fontesAdmin');
    const inputImagem = document.getElementById('imagemUrlAdmin');

    // Botões JSON
    const btnExportar = document.getElementById('btnExportarJSON');
    const btnImportar = document.getElementById('btnImportarJSON');
    const inputImportar = document.getElementById('inputImportarJSON');

    let atividadeEmEdicaoAdmin = null;

    // ====================== RENDERIZAR LISTA ADMIN ======================
    function renderizarAdmin() {
        const filtradas = aplicarFiltros(atividades);
        listaAdmin.innerHTML = renderizarCardsComAcao(filtradas);
        atualizarContadores();
    }

    // ====================== EVENTOS DA LISTA ADMIN ======================
    listaAdmin.addEventListener('click', (e) => {
        const target = e.target.closest('button');
        if (!target) return;

        const id = target.dataset.id;
        if (!id) return;

        if (target.classList.contains('btn-excluir-admin')) {
            if (confirm('Tem certeza que deseja excluir esta atividade?')) {
                excluirAtividadeAdmin(id);
            }
        } else if (target.classList.contains('btn-editar-admin')) {
            editarAtividadeAdmin(id);
        }
    });

    // ====================== CRUD ADMIN ======================
    function adicionarAtividadeAdmin(dados) {
        const nova = new Atividade(dados);
        atividades.push(nova);
        salvarAtividades(atividades);
        renderizarAdmin();
    }

    function atualizarAtividadeAdmin(id, dados) {
        const index = atividades.findIndex(a => a.id === id);
        if (index === -1) return;
        const original = atividades[index];
        const atualizada = new Atividade({
            ...dados,
            id: original.id,
            criadoEm: original.criadoEm
        });
        atividades[index] = atualizada;
        salvarAtividades(atividades);
        renderizarAdmin();
    }

    function excluirAtividadeAdmin(id) {
        atividades = atividades.filter(a => a.id !== id);
        salvarAtividades(atividades);
        renderizarAdmin();
    }

    function editarAtividadeAdmin(id) {
        const atv = atividades.find(a => a.id === id);
        if (!atv) return;

        atividadeEmEdicaoAdmin = id;
        modalTitulo.textContent = '✏️ Editar Atividade';
        idEdicao.value = id;
        inputNome.value = atv.nome || '';
        inputEscola.value = atv.escola;
        inputAno.value = atv.anoEscolar;
        selectUnidade.value = atv.unidade;
        inputMateria.value = atv.materia;
        inputData.value = atv.data;
        textQuestoes.value = atv.questoes;
        textResposta.value = atv.respostaTexto;
        inputFontes.value = atv.fontes;
        inputImagem.value = atv.imagemUrl;

        abrirModalAdmin();
    }

    function resetarFormAdmin() {
        form.reset();
        idEdicao.value = '';
        atividadeEmEdicaoAdmin = null;
        modalTitulo.textContent = '➕ Nova Atividade';
        if (!inputData.value) {
            const hoje = new Date().toISOString().split('T')[0];
            inputData.value = hoje;
        }
    }

    // ====================== MODAL ADMIN ======================
    function abrirModalAdmin() {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function fecharModalAdmin() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        resetarFormAdmin();
    }

    btnAbrir.addEventListener('click', () => {
        resetarFormAdmin();
        const hoje = new Date().toISOString().split('T')[0];
        inputData.value = hoje;
        abrirModalAdmin();
    });

    btnFechar.addEventListener('click', fecharModalAdmin);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) fecharModalAdmin();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            fecharModalAdmin();
        }
    });

    // ====================== SUBMISSÃO DO FORM ADMIN ======================
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const dados = {
            nome: inputNome.value,
            escola: inputEscola.value,
            anoEscolar: inputAno.value,
            unidade: selectUnidade.value,
            materia: inputMateria.value,
            data: inputData.value,
            questoes: textQuestoes.value,
            respostaTexto: textResposta.value,
            fontes: inputFontes.value,
            imagemUrl: inputImagem.value
        };

        if (!dados.nome || !dados.escola || !dados.anoEscolar || !dados.unidade || 
            !dados.materia || !dados.data || !dados.questoes || !dados.respostaTexto) {
            alert('Por favor, preencha todos os campos obrigatórios (*).');
            return;
        }

        const idEdit = idEdicao.value;
        if (idEdit) {
            atualizarAtividadeAdmin(idEdit, dados);
        } else {
            adicionarAtividadeAdmin(dados);
        }

        fecharModalAdmin();
    });

    // ====================== BOTÕES JSON ======================
    btnExportar.addEventListener('click', exportarJSON);

    btnImportar.addEventListener('click', () => {
        inputImportar.click();
    });

    inputImportar.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            importarJSON(file);
        }
        inputImportar.value = '';
    });

    // ====================== INICIALIZAÇÃO ======================
    renderizarAdmin();

    console.log('⚙️ Painel de Administração carregado!');
    console.log(`📊 ${atividades.length} atividades sendo gerenciadas.`);
});
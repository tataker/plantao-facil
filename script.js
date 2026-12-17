// ===== ESTADO DA APLICAÇÃO E ARMAZENAMENTO (localStorage) =====
// Mudei a versão para v2 para já carregar a escala real alternada sem conflitar com o teste antigo
const CHAVE_LOCAIS = "plantaofacil_locais_v2";
const CHAVE_DIAS = "plantaofacil_dias_v2";

let dataAtual = new Date();
let mesExibido = dataAtual.getMonth();
let anoExibido = dataAtual.getFullYear();

// Já inicia com a escala real da sua esposa: HTO e UPA em 12x60 alternando Noite -> Dia
let locais = JSON.parse(localStorage.getItem(CHAVE_LOCAIS)) || [
    {
        id: "hto-real",
        nome: "HTO",
        escala: "12x60",
        horasTrabalho: 12,
        horasFolga: 60,
        cor: "#e55955",
        turno: "Alternado-Noite",
        horaInicio: "19:00",
        dataInicio: "2026-12-10"
    },
    {
        id: "upa-real",
        nome: "UPA",
        escala: "12x60",
        horasTrabalho: 12,
        horasFolga: 60,
        cor: "#1e8ea3",
        turno: "Alternado-Noite",
        horaInicio: "19:00",
        dataInicio: "2026-12-11"
    }
];

let registrosDias = JSON.parse(localStorage.getItem(CHAVE_DIAS)) || {};

function salvarNoNavegador() {
    localStorage.setItem(CHAVE_LOCAIS, JSON.stringify(locais));
    localStorage.setItem(CHAVE_DIAS, JSON.stringify(registrosDias));
}

// ===== FUNÇÕES AUXILIARES DE DATA E TURNO =====
function formatarDataISO(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function criarDataLocal(iso) {
    const [ano, mes, dia] = iso.split("-").map(Number);
    return new Date(ano, mes - 1, dia);
}

function formatarDataBR(iso) {
    if (!iso) return "";
    const [ano, mes, dia] = iso.split("-");
    return `${dia}/${mes}/${ano}`;
}

// Retorna o ícone e a classe visual conforme o turno efetivo (Sol, Lua ou 24h)
function obterInfoTurno(turno) {
    if (turno === "Noturno" || turno === "Alternado-Noite") {
        return { icone: '<i class="fa-solid fa-moon"></i>', classe: "turno-noturno" };
    }
    if (turno === "Integral") {
        return { icone: '<i class="fa-solid fa-clock"></i>', classe: "turno-integral" };
    }
    return { icone: '<i class="fa-solid fa-sun"></i>', classe: "turno-diurno" };
}

function obterCicloHoras(local) {
    if (local.escala === "personalizada") {
        return {
            trabalho: Number(local.horasTrabalho) || 12,
            folga: Number(local.horasFolga) || 60
        };
    }
    const [trabalho, folga] = local.escala.split("x").map(Number);
    return { trabalho, folga };
}

// Verifica se um local tem plantão na data e calcula se é Diurno ou Noturno (quando alternado)
function obterDetalhesPlantaoNoDia(local, dataAlvo) {
    const inicio = criarDataLocal(local.dataInicio);
    const diffMs = dataAlvo.getTime() - inicio.getTime();
    const diffDias = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDias < 0) return null;

    const { trabalho, folga } = obterCicloHoras(local);
    const cicloTotalDias = (trabalho + folga) / 24;

    if (cicloTotalDias <= 0) return null;

    let trabalhaHoje = false;
    let numeroPlantao = 0;

    if (Number.isInteger(cicloTotalDias)) {
        trabalhaHoje = diffDias % cicloTotalDias === 0;
        numeroPlantao = Math.floor(diffDias / cicloTotalDias);
    } else {
        const diffHoras = diffDias * 24;
        const cicloHoras = trabalho + folga;
        trabalhaHoje = (diffHoras % cicloHoras) < trabalho;
        numeroPlantao = Math.floor(diffHoras / cicloHoras);
    }

    if (!trabalhaHoje) return null;

    // Calcula o turno real daquele dia específico
    let turnoEfetivo = local.turno;
    let horaEfetiva = local.horaInicio;

    if (local.turno === "Alternado-Noite") {
        if (numeroPlantao % 2 === 0) {
            turnoEfetivo = "Noturno";
            horaEfetiva = "19:00";
        } else {
            turnoEfetivo = "Diurno";
            horaEfetiva = "07:00";
        }
    } else if (local.turno === "Alternado-Dia") {
        if (numeroPlantao % 2 === 0) {
            turnoEfetivo = "Diurno";
            horaEfetiva = "07:00";
        } else {
            turnoEfetivo = "Noturno";
            horaEfetiva = "19:00";
        }
    }

    return {
        ...local,
        turnoEfetivo,
        horaEfetiva
    };
}

// Retorna todos os plantões já com o turno certo (Diurno/Noturno) para a data
function obterPlantoesDoDia(dataAlvo) {
    const lista = [];
    locais.forEach((local) => {
        const detalhe = obterDetalhesPlantaoNoDia(local, dataAlvo);
        if (detalhe) lista.push(detalhe);
    });
    return lista;
}

// Checa se dois locais do mesmo dia têm conflito real de horário
function detectarConflito(plantoesDoDia) {
    if (plantoesDoDia.length < 2) return false;

    for (let i = 0; i < plantoesDoDia.length; i++) {
        for (let j = i + 1; j < plantoesDoDia.length; j++) {
            const a = plantoesDoDia[i];
            const b = plantoesDoDia[j];

            if (a.turnoEfetivo === "Integral" || b.turnoEfetivo === "Integral") return true;
            if (a.turnoEfetivo === b.turnoEfetivo) return true;
            if (a.horaEfetiva === b.horaEfetiva) return true;
        }
    }
    return false;
}

// ===== REFERÊNCIAS DO DOM =====
const listaLocaisEl = document.getElementById("lista-locais");
const contadorLocaisEl = document.getElementById("contador-locais");
const formLocal = document.getElementById("form-local");
const tituloFormLocal = document.getElementById("titulo-form-local");
const campoLocalId = document.getElementById("local-id");
const campoLocalNome = document.getElementById("local-nome");
const campoLocalEscala = document.getElementById("local-escala");
const campoLocalCor = document.getElementById("local-cor");
const camposPersonalizada = document.getElementById("campos-personalizada");
const campoHorasTrabalho = document.getElementById("horas-trabalho");
const campoHorasFolga = document.getElementById("horas-folga");
const campoLocalTurno = document.getElementById("local-turno");
const campoLocalHoraInicio = document.getElementById("local-hora-inicio");
const campoLocalDataInicio = document.getElementById("local-data-inicio");

const btnNovoLocal = document.getElementById("btn-novo-local");
const btnCancelarLocal = document.getElementById("btn-cancelar-local");
const btnVerPermutas = document.getElementById("btn-ver-permutas");
const btnFecharPermutas = document.getElementById("btn-fechar-permutas");
const btnExportar = document.getElementById("btn-exportar");
const secaoPermutas = document.getElementById("secao-permutas");
const listaPermutasEl = document.getElementById("lista-permutas");
const badgePermutas = document.getElementById("badge-permutas");

const btnMesAnterior = document.getElementById("btn-mes-anterior");
const btnMesProximo = document.getElementById("btn-mes-proximo");
const mesAnoTitulo = document.getElementById("mes-ano-titulo");
const gradeCalendario = document.getElementById("grade-calendario");

const totalPlantoesEl = document.getElementById("total-plantoes");
const proximoPlantaoEl = document.getElementById("proximo-plantao");
const totalConflitosEl = document.getElementById("total-conflitos");
const totalPendentesEl = document.getElementById("total-pendentes");

const modalDia = document.getElementById("modal-dia");
const modalTituloDia = document.getElementById("modal-titulo-dia");
const modalPlantoesDia = document.getElementById("modal-plantoes-dia");
const modalDataIso = document.getElementById("modal-data-iso");
const btnFecharModal = document.getElementById("btn-fechar-modal");
const formDetalhesDia = document.getElementById("form-detalhes-dia");
const checkTemPermuta = document.getElementById("tem-permuta");
const camposPermuta = document.getElementById("campos-permuta");
const campoPermutaTipo = document.getElementById("permuta-tipo");
const campoPermutaColega = document.getElementById("permuta-colega");
const campoPermutaDataDev = document.getElementById("permuta-data-devolucao");
const campoPermutaStatus = document.getElementById("permuta-status");
const campoDiaObs = document.getElementById("dia-observacao");
const btnLimparDia = document.getElementById("btn-limpar-dia");

// ===== RENDERIZAÇÃO DOS LOCAIS (MÁX. 3) =====
function renderizarLocais() {
    contadorLocaisEl.textContent = `${locais.length} / 3`;
    listaLocaisEl.innerHTML = "";

    if (locais.length === 0) {
        listaLocaisEl.innerHTML = `<p class="vazio">Nenhum local cadastrado. Clique em "Nova Escala" para começar.</p>`;
        return;
    }

    locais.forEach((local) => {
        const card = document.createElement("div");
        card.className = "card-local";
        card.style.borderLeftColor = local.cor;

        const textoEscala =
            local.escala === "personalizada"
                ? `${local.horasTrabalho}x${local.horasFolga}`
                : local.escala;

        const infoTurno = obterInfoTurno(local.turno);
        const labelTurno = local.turno.startsWith("Alternado")
            ? "Alternado (Dia/Noite)"
            : `${local.turno} (${local.horaInicio})`;

        card.innerHTML = `
            <div class="card-local-topo">
                <span class="card-local-nome">${local.nome}</span>
                <div class="card-local-acoes">
                    <button class="btn-mini" title="Editar" onclick="editarLocal('${local.id}')">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn-mini excluir" title="Remover" onclick="excluirLocal('${local.id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="card-local-meta">
                <span><i class="fa-solid fa-rotate"></i> ${textoEscala}</span>
                <span>${infoTurno.icone} ${labelTurno}</span>
                <span><i class="fa-solid fa-calendar-day"></i> Início: ${formatarDataBR(local.dataInicio)}</span>
            </div>
        `;
        listaLocaisEl.appendChild(card);
    });
}

function abrirFormLocal(local = null) {
    if (!local && locais.length >= 3) {
        alert("Você já cadastrou o limite máximo de 3 estabelecimentos. Edite ou remova um existente.");
        return;
    }

    formLocal.classList.remove("oculto");

    if (local) {
        tituloFormLocal.textContent = "Editar Estabelecimento";
        campoLocalId.value = local.id;
        campoLocalNome.value = local.nome;
        campoLocalEscala.value = local.escala;
        campoLocalCor.value = local.cor;
        campoHorasTrabalho.value = local.horasTrabalho || 12;
        campoHorasFolga.value = local.horasFolga || 60;
        campoLocalTurno.value = local.turno;
        campoLocalHoraInicio.value = local.horaInicio;
        campoLocalDataInicio.value = local.dataInicio;
    } else {
        tituloFormLocal.textContent = "Adicionar Estabelecimento";
        formLocal.reset();
        campoLocalId.value = "";
        const coresSugeridas = ["#e55955", "#1e8ea3", "#7c5cbf"];
        campoLocalCor.value = coresSugeridas[locais.length % coresSugeridas.length];
        campoLocalDataInicio.value = formatarDataISO(new Date(anoExibido, mesExibido, 1));
    }

    camposPersonalizada.classList.toggle("oculto", campoLocalEscala.value !== "personalizada");
}

window.editarLocal = function (id) {
    const local = locais.find((item) => item.id === id);
    if (local) abrirFormLocal(local);
};

window.excluirLocal = function (id) {
    const local = locais.find((item) => item.id === id);
    if (!local) return;
    if (confirm(`Deseja remover "${local.nome}" da sua escala?`)) {
        locais = locais.filter((item) => item.id !== id);
        salvarNoNavegador();
        atualizarTela();
    }
};

// ===== RENDERIZAÇÃO DO CALENDÁRIO E RESUMO =====
function renderizarCalendario() {
    const nomeMes = new Date(anoExibido, mesExibido, 1).toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric"
    });
    mesAnoTitulo.textContent = nomeMes;
    gradeCalendario.innerHTML = "";

    const primeiroDiaSemana = new Date(anoExibido, mesExibido, 1).getDay();
    const totalDiasMes = new Date(anoExibido, mesExibido + 1, 0).getDate();
    const hojeISO = formatarDataISO(new Date());

    for (let i = 0; i < primeiroDiaSemana; i++) {
        const vazio = document.createElement("div");
        vazio.className = "dia-celula vazio";
        gradeCalendario.appendChild(vazio);
    }

    let contadorPlantoes = 0;
    let contadorConflitos = 0;

    for (let dia = 1; dia <= totalDiasMes; dia++) {
        const dataCelula = new Date(anoExibido, mesExibido, dia);
        const iso = formatarDataISO(dataCelula);
        const plantoes = obterPlantoesDoDia(dataCelula);
        const temConflito = detectarConflito(plantoes);
        const registro = registrosDias[iso];

        contadorPlantoes += plantoes.length;
        if (temConflito) contadorConflitos++;

        const celula = document.createElement("div");
        celula.className = "dia-celula";
        if (iso === hojeISO) celula.classList.add("hoje");
        if (temConflito) celula.classList.add("conflito");

        let htmlBadges = "";
        if (registro?.temPermuta) {
            htmlBadges += `<span class="bolinha bolinha-permuta" title="Com permuta"></span>`;
        }
        if (registro?.observacao) {
            htmlBadges += `<span class="bolinha bolinha-lembrete" title="Possui observação"></span>`;
        }

        let htmlPlantoes = "";
        plantoes.forEach((p) => {
            const infoTurno = obterInfoTurno(p.turnoEfetivo);
            htmlPlantoes += `<div class="etiqueta-plantao ${infoTurno.classe}" style="background-color:${p.cor}" title="${p.nome} (${p.turnoEfetivo} - ${p.horaEfetiva})">${infoTurno.icone} <span>${p.nome} • ${p.horaEfetiva}</span></div>`;
        });

        if (temConflito) {
            htmlPlantoes += `<span class="etiqueta-info etiqueta-conflito">Conflito!</span>`;
        } else if (registro?.temPermuta) {
            const labelStatus = registro.permutaStatus === "batida" ? "Permuta paga" : "Permuta";
            htmlPlantoes += `<span class="etiqueta-info etiqueta-permuta">${labelStatus}</span>`;
        }

        celula.innerHTML = `
            <div class="dia-topo">
                <span class="dia-numero">${dia}</span>
                <div class="dia-badges">${htmlBadges}</div>
            </div>
            ${htmlPlantoes}
        `;

        celula.addEventListener("click", () => abrirModalDia(iso));
        gradeCalendario.appendChild(celula);
    }

    totalPlantoesEl.textContent = contadorPlantoes;
    totalConflitosEl.textContent = contadorConflitos;
    atualizarProximoPlantao();
    atualizarListaPermutas();
}

function atualizarProximoPlantao() {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    if (locais.length === 0) {
        proximoPlantaoEl.textContent = "Nenhum";
        return;
    }

    for (let i = 0; i < 60; i++) {
        const teste = new Date(hoje);
        teste.setDate(hoje.getDate() + i);
        const plantoes = obterPlantoesDoDia(teste);

        if (plantoes.length > 0) {
            const diaTexto = i === 0 ? "Hoje" : i === 1 ? "Amanhã" : formatarDataBR(formatarDataISO(teste));
            proximoPlantaoEl.textContent = `${diaTexto} (${plantoes[0].nome} - ${plantoes[0].turnoEfetivo})`;
            return;
        }
    }

    proximoPlantaoEl.textContent = "Sem plantão";
}

function atualizarListaPermutas() {
    const entradas = Object.entries(registrosDias)
        .filter(([, reg]) => reg.temPermuta || reg.observacao)
        .sort(([a], [b]) => a.localeCompare(b));

    const pendentes = entradas.filter(([, reg]) => reg.temPermuta && reg.permutaStatus === "pendente").length;
    totalPendentesEl.textContent = pendentes;
    badgePermutas.textContent = pendentes;

    if (entradas.length === 0) {
        listaPermutasEl.innerHTML = `<p class="vazio">Nenhuma permuta registrada ainda. Clique em qualquer dia do calendário para adicionar uma troca ou observação.</p>`;
        return;
    }

    listaPermutasEl.innerHTML = "";
    entradas.forEach(([iso, reg]) => {
        const card = document.createElement("div");
        card.className = "card-permuta";
        card.onclick = () => abrirModalDia(iso);

        let conteudo = `<strong>${formatarDataBR(iso)}</strong>`;
        if (reg.temPermuta) {
            const tipoTexto = reg.permutaTipo === "cobri" ? "Cobri colega" : "Entreguei plantão";
            const statusClass = reg.permutaStatus === "batida" ? "status-batida" : "status-pendente";
            const statusTexto = reg.permutaStatus === "batida" ? "Batida / Paga" : "Pendente";
            conteudo += `
                <span class="status-pill ${statusClass}">${statusTexto}</span>
                <span><i class="fa-solid fa-right-left"></i> ${tipoTexto} ${reg.permutaColega ? `com <strong>${reg.permutaColega}</strong>` : ""}</span>
                ${reg.permutaDataDev ? `<span><i class="fa-solid fa-calendar-check"></i> Devolução: ${formatarDataBR(reg.permutaDataDev)}</span>` : ""}
            `;
        }
        if (reg.observacao) {
            conteudo += `<span style="font-size:12.5px;color:#6e6363;"><i class="fa-solid fa-note-sticky"></i> ${reg.observacao}</span>`;
        }

        card.innerHTML = conteudo;
        listaPermutasEl.appendChild(card);
    });
}

// ===== MODAL DO DIA =====
function abrirModalDia(iso) {
    modalDataIso.value = iso;
    modalTituloDia.textContent = `Dia ${formatarDataBR(iso)}`;

    const dataObj = criarDataLocal(iso);
    const plantoes = obterPlantoesDoDia(dataObj);
    modalPlantoesDia.innerHTML = "";

    if (plantoes.length === 0) {
        modalPlantoesDia.innerHTML = `<p class="vazio">Folga prevista neste dia.</p>`;
    } else {
        plantoes.forEach((p) => {
            const infoTurno = obterInfoTurno(p.turnoEfetivo);
            modalPlantoesDia.innerHTML += `<div class="etiqueta-plantao ${infoTurno.classe}" style="background-color:${p.cor}; padding:8px 12px; font-size:13px;">${infoTurno.icone} <span>${p.nome} — ${p.turnoEfetivo} (início ${p.horaEfetiva})</span></div>`;
        });
    }

    const reg = registrosDias[iso] || {};
    checkTemPermuta.checked = Boolean(reg.temPermuta);
    camposPermuta.classList.toggle("oculto", !checkTemPermuta.checked);
    campoPermutaTipo.value = reg.permutaTipo || "entreguei";
    campoPermutaColega.value = reg.permutaColega || "";
    campoPermutaDataDev.value = reg.permutaDataDev || "";
    campoPermutaStatus.value = reg.permutaStatus || "pendente";
    campoDiaObs.value = reg.observacao || "";

    modalDia.classList.remove("oculto");
}

function atualizarTela() {
    renderizarLocais();
    renderizarCalendario();
}

// ===== EVENTOS =====
btnNovoLocal.addEventListener("click", () => abrirFormLocal());
btnCancelarLocal.addEventListener("click", () => formLocal.classList.add("oculto"));

campoLocalEscala.addEventListener("change", () => {
    camposPersonalizada.classList.toggle("oculto", campoLocalEscala.value !== "personalizada");
});

formLocal.addEventListener("submit", (e) => {
    e.preventDefault();

    const idExistente = campoLocalId.value;
    const novoLocal = {
        id: idExistente || `local-${Date.now()}`,
        nome: campoLocalNome.value.trim(),
        escala: campoLocalEscala.value,
        horasTrabalho: Number(campoHorasTrabalho.value) || 12,
        horasFolga: Number(campoHorasFolga.value) || 60,
        cor: campoLocalCor.value,
        turno: campoLocalTurno.value,
        horaInicio: campoLocalHoraInicio.value,
        dataInicio: campoLocalDataInicio.value
    };

    if (idExistente) {
        locais = locais.map((l) => (l.id === idExistente ? novoLocal : l));
    } else {
        if (locais.length >= 3) {
            alert("Limite máximo de 3 estabelecimentos atingido.");
            return;
        }
        locais.push(novoLocal);
    }

    salvarNoNavegador();
    formLocal.classList.add("oculto");
    atualizarTela();
});

btnMesAnterior.addEventListener("click", () => {
    mesExibido--;
    if (mesExibido < 0) {
        mesExibido = 11;
        anoExibido--;
    }
    renderizarCalendario();
});

btnMesProximo.addEventListener("click", () => {
    mesExibido++;
    if (mesExibido > 11) {
        mesExibido = 0;
        anoExibido++;
    }
    renderizarCalendario();
});

btnVerPermutas.addEventListener("click", () => {
    secaoPermutas.classList.toggle("oculto");
    if (!secaoPermutas.classList.contains("oculto")) {
        secaoPermutas.scrollIntoView({ behavior: "smooth" });
    }
});

btnFecharPermutas.addEventListener("click", () => secaoPermutas.classList.add("oculto"));
btnExportar.addEventListener("click", () => window.print());

btnFecharModal.addEventListener("click", () => modalDia.classList.add("oculto"));
modalDia.addEventListener("click", (e) => {
    if (e.target === modalDia) modalDia.classList.add("oculto");
});

checkTemPermuta.addEventListener("change", () => {
    camposPermuta.classList.toggle("oculto", !checkTemPermuta.checked);
});

formDetalhesDia.addEventListener("submit", (e) => {
    e.preventDefault();
    const iso = modalDataIso.value;
    const temPermuta = checkTemPermuta.checked;
    const observacao = campoDiaObs.value.trim();

    if (!temPermuta && !observacao) {
        delete registrosDias[iso];
    } else {
        registrosDias[iso] = {
            temPermuta,
            permutaTipo: campoPermutaTipo.value,
            permutaColega: campoPermutaColega.value.trim(),
            permutaDataDev: campoPermutaDataDev.value,
            permutaStatus: campoPermutaStatus.value,
            observacao
        };
    }

    salvarNoNavegador();
    modalDia.classList.add("oculto");
    renderizarCalendario();
});

btnLimparDia.addEventListener("click", () => {
    const iso = modalDataIso.value;
    delete registrosDias[iso];
    salvarNoNavegador();
    modalDia.classList.add("oculto");
    renderizarCalendario();
});

// Inicialização
atualizarTela();
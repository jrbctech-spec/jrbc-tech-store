function calcularEscopo() {
  const tipo = document.getElementById('project-type').value;
  const qty = parseInt(document.getElementById('project-qty').value) || 1;
  const res = document.getElementById('escopo-resultado');

  if (tipo === 'rede') {
    const cabosMetros = qty * 45;
    const conectores = qty * 2;
    const horas = Math.ceil(qty * 1.5);
    const dias = Math.ceil(horas / 6);

    res.innerHTML = `
      <strong style="color: var(--green);">Lista de Materiais Necessários:</strong>
      <ul style="font-size: 13px; color: var(--text-muted); margin: 8px 0; padding-left: 20px;">
        <li>${cabosMetros}m de Cabo Cat6 Homologado 100% Cobre</li>
        <li>${conectores} Conectores Macho RJ-45 Cat6 + ${qty} Keystones Fêmea</li>
        <li>${qty} Patch Cords de manobra (1,5m)</li>
        <li>${qty} Caixas de sobrepor com espelho</li>
      </ul>
      <div style="font-size: 13px; border-top: 1px solid var(--border); padding-top: 8px;">
        <strong>Mão de Obra Estimada:</strong> ${horas} horas técnicas (~${dias} dia(s) úteis)<br>
        <strong>Garantia de Certificação:</strong> 1 ano na infraestrutura
      </div>
    `;
  } else {
    res.innerHTML = `
      <strong style="color: var(--green);">Serviço de Bancada / Servidor:</strong>
      <ul style="font-size: 13px; color: var(--text-muted); margin: 8px 0; padding-left: 20px;">
        <li>Montagem e fixação em Rack 19"</li>
        <li>Configuração de controladora RAID 1/5/10</li>
        <li>Instalação e endurecimento do Proxmox VE / Hyper-V</li>
        <li>Testes de estresse de memória ECC e conectividade IPMI</li>
      </ul>
      <div style="font-size: 13px; border-top: 1px solid var(--border); padding-top: 8px;">
        <strong>Prazo Técnico de Execução:</strong> 4 a 8 horas úteis
      </div>
    `;
  }
}

function solicitarOrcamentoFormal() {
  const tipo = document.getElementById('project-type').value;
  const qty = document.getElementById('project-qty').value;
  const msg = `Olá, solicito orçamento formal para o projeto: ${tipo.toUpperCase()} com quantidade de ${qty}.`;
  window.open(`https://wa.me/5563936180837?text=${encodeURIComponent(msg)}`, '_blank');
}

function solicitarContatoCorporativo(item) {
  const msg = `Olá, gostaria de cotação corporativa B2B para: ${item}.`;
  window.open(`https://wa.me/5563936180837?text=${encodeURIComponent(msg)}`, '_blank');
}

// Inicializa na carga da página
calcularEscopo();

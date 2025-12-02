const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

let alunos = [
  {
    "id": 1,
    "nome": "Maria Silva",
    "cpf": "12345678901",
    "cep": "01234567",
    "uf": "SP",
    "rua": "Av. Central",
    "numero": 123,
    "complemento": "Apto 12"
  },
  {
    "id": 2,
    "nome": "João Pereira",
    "cpf": "11122233344",
    "cep": "87654321",
    "uf": "RJ",
    "rua": "Rua das Flores",
    "numero": 45,
    "complemento": null
  }
];
let nextId = alunos.length > 0 ? Math.max(...alunos.map(a => a.id)) + 1 : 1;

function validarAluno(aluno, isNew = false) {
  const errors = [];
  const { nome, cpf, cep, uf, rua, numero } = aluno;

  if (!nome || typeof nome !== 'string' || nome.trim().length === 0) {
    errors.push("Nome é obrigatório.");
  }

  if (!cpf || typeof cpf !== 'string' || !/^\d{11}$/.test(cpf)) {
    errors.push("CPF é obrigatório e deve ter exatamente 11 dígitos numéricos.");
  } else if (isNew && alunos.some(a => a.cpf === cpf)) {
    errors.push("CPF já cadastrado.");
    return ['CPF já cadastrado.', 409];
  }

  if (!cep || typeof cep !== 'string' || !/^\d{8}$/.test(cep)) {
    errors.push("CEP é obrigatório e deve ter exatamente 8 dígitos numéricos.");
  }

  if (!uf || typeof uf !== 'string' || !/^[A-Z]{2}$/.test(uf.toUpperCase())) {
    errors.push("UF é obrigatório e deve ter exatamente 2 letras (ex.: SP).");
  }

  if (!rua || typeof rua !== 'string' || rua.trim().length === 0) {
    errors.push("Rua é obrigatória.");
  }

  if (numero === undefined || typeof numero !== 'number' || isNaN(numero) || numero <= 0) {
    errors.push("Número é obrigatório e deve ser um valor numérico positivo.");
  }

  return errors.length > 0 ? errors : true;
}

app.get('/alunos', (req, res) => {
  return res.status(200).json(alunos);
});

app.get('/alunos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const aluno = alunos.find(a => a.id === id);

  if (!aluno) {
    return res.status(404).json({ message: "Aluno não encontrado." });
  }

  return res.status(200).json(aluno);
});

app.post('/alunos', (req, res) => {
  const novoAluno = req.body;
  const validacaoResultado = validarAluno(novoAluno, true);

  if (Array.isArray(validacaoResultado) && validacaoResultado.length > 0) {
    const status = validacaoResultado.includes('CPF já cadastrado.') ? 409 : 400;
    const mensagem = status === 409 
      ? validacaoResultado[0] 
      : `Erros de validação: ${validacaoResultado.join(', ')}`;
      
    return res.status(status).json({ message: mensagem });
  }

  const alunoCompleto = {
    id: nextId++,
    ...novoAluno
  };
  alunos.push(alunoCompleto);

  return res.status(201).json(alunoCompleto);
});

app.put('/alunos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const novosDados = req.body;
  const alunoIndex = alunos.findIndex(a => a.id === id);

  if (alunoIndex === -1) {
    return res.status(404).json({ message: "Aluno não encontrado." });
  }

  const alunoExistente = alunos[alunoIndex];

  const alunoParaValidar = {
    ...alunoExistente,
    ...novosDados,    
    id: id             
  };

  if(novosDados.cpf && novosDados.cpf !== alunoExistente.cpf && alunos.some((a, index) => a.cpf === novosDados.cpf && index !== alunoIndex)) {
      return res.status(409).json({ message: "CPF já cadastrado em outro aluno." });
  }

  const validacaoResultado = validarAluno(alunoParaValidar, false);
  
  if (Array.isArray(validacaoResultado) && validacaoResultado.length > 0) {
      const errosFiltrados = validacaoResultado.filter(e => e !== 'CPF já cadastrado.');
      
      if(errosFiltrados.length > 0) {
        return res.status(400).json({ message: `Erros de validação: ${errosFiltrados.join(', ')}` });
      }
  }

  alunos[alunoIndex] = alunoParaValidar;
  
  return res.status(200).json(alunos[alunoIndex]);
});

app.delete('/alunos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const alunoIndex = alunos.findIndex(a => a.id === id);

  if (alunoIndex === -1) {
    return res.status(404).json({ message: "Aluno não encontrado." });
  }

  alunos.splice(alunoIndex, 1);

  return res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});
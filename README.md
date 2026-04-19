# 🎨 Canva Pro 30 Dias - Loja com Integração SyncPayments

Plataforma de vendas de acesso Canva Pro com integração de pagamento via PIX usando a API SyncPayments.

## 🚀 Setup Rápido

### 1. Instalar Dependências
```bash
npm install
```

### 2. Rodar o Servidor
```bash
npm start
# ou
node server.js
```

O servidor estará disponível em: **http://localhost:3001**

## 📋 Requisitos

- **Node.js** v14 ou superior
- Credenciais **SyncPayments** (já configuradas no `server.js`)

## 🔧 Configuração

As credenciais da Sync estão em `server.js`:

```javascript
const CONFIG = {
    port: 3001,
    syncApi: {
        baseUrl: 'https://api.syncpayments.com.br',
        clientId: '972e499a-7529-4b01-a7d9-9bd92e96d223',
        clientSecret: '1cceee66-5407-45f0-a114-c63dfe3dfad1'
    }
};
```

## 🎯 Fluxo de Pagamento

1. **Step 1**: Seleciona o plano (Canva Pro 30 Dias - R$ 15,90)
2. **Step 2**: Escolhe método de entrega (Via WhatsApp)
3. **Step 3**: Preenche dados e gera PIX
4. **Pagamento**: Escaneia QR Code ou copia o código PIX
5. **Confirmação**: Sistema verifica status automaticamente

## 🔌 API Endpoints

### POST `/api/pix`
Gera uma cobrança PIX

**Request:**
```json
{
    "amount": 15.90,
    "credits": 30,
    "name": "João Silva",
    "email": "joao@email.com",
    "phone": "11987654321"
}
```

**Response:**
```json
{
    "pix_code": "00020126580014br.gov.bcb.pix...",
    "identifier": "abc123def456",
    "status": "pending"
}
```

### GET `/api/transaction/:id`
Verifica o status de uma transação

**Response:**
```json
{
    "data": {
        "status": "completed",
        "amount": 15.90,
        "identifier": "abc123def456"
    }
}
```

## 🎨 Personalização

### Alterar Preço
Edite no `index.html`, seção do package-card:
```html
<div class="package-card gold" data-credits="30" data-price="15.90" onclick="selectPackage(this)">
```

### Alterar Telefone WhatsApp
Localize no `script.js` e altere `38998309087` para seu número.

## 🛡️ Segurança

- Credenciais SyncPayments mantidas no servidor (não expostas ao cliente)
- Validação de entrada nos campos do formulário
- CORS habilitado apenas localmente para testes

## 📝 Estrutura de Arquivos

```
├── index.html           # Landing page com formulário
├── server.js            # Servidor Node.js com integração Sync
├── package.json         # Dependências do projeto
└── README.md           # Este arquivo
```

## 🐛 Troubleshooting

### Erro: "Servidor não encontrado"
- Certifique-se de que o servidor está rodando: `node server.js`
- Verifique se a porta 3001 está disponível

### Erro: "Falha ao obter token"
- Verifique as credenciais SyncPayments em `server.js`
- Verifique conexão com internet

### QR Code não aparece
- Verifique se o código PIX foi gerado corretamente
- Tente recarregar a página

## 📞 Suporte

Para dúvidas sobre a integração SyncPayments, acesse:
https://api.syncpayments.com.br

---

**Desenvolvido com ❤️**

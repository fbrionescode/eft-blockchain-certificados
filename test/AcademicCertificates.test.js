import hre from "hardhat";
import { expect } from "chai";

describe("Contrato: AcademicCertificates (Pruebas Unitarias)", function () {
  let ethers;
  let AcademicCertificates;
  let contract;
  let owner;
  let student;
  let validator;

  beforeEach(async function () {
    const connection = hre.network.getOrCreate ? await hre.network.getOrCreate() : null;
    ethers = connection ? connection.ethers : hre.ethers;

    [owner, student, validator] = await ethers.getSigners();

    AcademicCertificates = await ethers.getContractFactory("AcademicCertificates");
    contract = await AcademicCertificates.deploy();
    await contract.waitForDeployment();
  });

  describe("Despliegue e Inicialización", function () {
    it("Debe asignar el propietario (Owner) correcto", async function () {
      expect(await contract.owner()).to.equal(owner.address);
    });
  });

  describe("Emisión de Certificados y Validaciones (TODOs 1, 2 y 3)", function () {
    it("Debe permitir al Owner emitir un certificado válido", async function () {
      const id = 101;
      const name = "Juan Perez";
      const hash = ethers.keccak256(ethers.toUtf8Bytes("diploma-juan-perez-2026"));

      await expect(contract.connect(owner).emitirCertificado(student.address, id, name, hash))
        .to.emit(contract, "CertificadoEmitido")
        .withArgs(student.address, id, hash);

      const cert = await contract.certificados(student.address);
      expect(cert.idCertificado).to.equal(id);
      expect(cert.nombreGraduado).to.equal(name);
      expect(cert.hashContenido).to.equal(hash);
      expect(cert.activo).to.be.true;
    });

    it("No debe permitir a una cuenta cualquiera (no Owner) emitir certificados", async function () {
      const id = 102;
      const name = "Maria Lopez";
      const hash = ethers.keccak256(ethers.toUtf8Bytes("diploma-maria-lopez-2026"));

      await expect(
        contract.connect(student).emitirCertificado(student.address, id, name, hash)
      ).to.be.revertedWithCustomError(contract, "OwnableUnauthorizedAccount");
    });

    it("TODO 1: Debe rechazar la dirección cero (address(0))", async function () {
      const hash = ethers.keccak256(ethers.toUtf8Bytes("diploma-nulo"));
      await expect(
        contract.connect(owner).emitirCertificado(ethers.ZeroAddress, 104, "Sin Wallet", hash)
      ).to.be.revertedWith("La wallet del estudiante no puede ser la direccion cero");
    });

    it("Debe rechazar un ID de certificado igual a 0", async function () {
      const hash = ethers.keccak256(ethers.toUtf8Bytes("diploma-id-cero"));
      await expect(
        contract.connect(owner).emitirCertificado(student.address, 0, "Folio Cero", hash)
      ).to.be.revertedWith("El ID del certificado debe ser mayor a cero");
    });

    it("TODO 2: Debe rechazar certificados duplicados para una misma wallet", async function () {
      const hash1 = ethers.keccak256(ethers.toUtf8Bytes("diploma-1"));
      const hash2 = ethers.keccak256(ethers.toUtf8Bytes("diploma-2"));

      await contract.connect(owner).emitirCertificado(student.address, 105, "Ana Torres", hash1);

      await expect(
        contract.connect(owner).emitirCertificado(student.address, 106, "Ana Torres", hash2)
      ).to.be.revertedWith("Esta wallet ya posee un certificado registrado");
    });

    it("TODO 3: Debe rechazar un hash criptográfico vacío (bytes32(0))", async function () {
      await expect(
        contract.connect(owner).emitirCertificado(student.address, 107, "Pedro Diaz", ethers.ZeroHash)
      ).to.be.revertedWith("El hash del contenido no puede estar vacio");
    });
  });

  describe("Revocación e Inactivación (TODO 4)", function () {
    const id = 103;
    const name = "Carlos Ruiz";
    let hash;

    beforeEach(async function () {
      hash = ethers.keccak256(ethers.toUtf8Bytes("diploma-carlos-ruiz-2026"));
      await contract.connect(owner).emitirCertificado(student.address, id, name, hash);
    });

    it("Debe permitir al Owner invalidar un certificado activo", async function () {
      await expect(contract.connect(owner).invalidarCertificado(student.address))
        .to.emit(contract, "CertificadoInvalidado")
        .withArgs(student.address, id);

      const cert = await contract.certificados(student.address);
      expect(cert.activo).to.be.false;
    });

    it("TODO 4: Debe rechazar invalidar un certificado inexistente o ya inactivo", async function () {
      await contract.connect(owner).invalidarCertificado(student.address);

      await expect(
        contract.connect(owner).invalidarCertificado(student.address)
      ).to.be.revertedWith("El certificado no existe o ya esta inactivo");

      await expect(
        contract.connect(owner).invalidarCertificado(validator.address)
      ).to.be.revertedWith("El certificado no existe o ya esta inactivo");
    });

    it("No debe permitir a un tercero no autorizado invalidar un certificado", async function () {
      await expect(
        contract.connect(validator).invalidarCertificado(student.address)
      ).to.be.revertedWithCustomError(contract, "OwnableUnauthorizedAccount");
    });
  });

  describe("Verificación Pública de Certificados (TODO 5)", function () {
    it("Debe permitir a cualquier validador consultar un certificado activo", async function () {
      const id = 200;
      const name = "Sofia Rojas";
      const hash = ethers.keccak256(ethers.toUtf8Bytes("diploma-sofia-rojas-2026"));

      await contract.connect(owner).emitirCertificado(student.address, id, name, hash);

      const [retId, retName, retHash, retActivo] = await contract
        .connect(validator)
        .verificarCertificado(student.address);

      expect(retId).to.equal(id);
      expect(retName).to.equal(name);
      expect(retHash).to.equal(hash);
      expect(retActivo).to.be.true;
    });

    it("TODO 5: Debe revertir si la wallet no tiene certificado o fue revocado", async function () {
      await expect(
        contract.connect(validator).verificarCertificado(student.address)
      ).to.be.revertedWith("No existe un certificado activo para esta wallet");

      const hash = ethers.keccak256(ethers.toUtf8Bytes("diploma-revocado"));
      await contract.connect(owner).emitirCertificado(student.address, 201, "Luis Vera", hash);
      await contract.connect(owner).invalidarCertificado(student.address);

      await expect(
        contract.connect(validator).verificarCertificado(student.address)
      ).to.be.revertedWith("No existe un certificado activo para esta wallet");
    });
  });
});

import { PageContainer } from '../components/ui/PageContainer';

interface TermsSection {
  id: string;
  title: string;
  content: string[];
}

const TERMS_SECTIONS: TermsSection[] = [
  {
    id: 'normas-de-uso',
    title: '1. Normas generales de uso de la plataforma',
    content: [
      'AlToque es una plataforma digital que facilita el contacto entre personas que necesitan resolver reparaciones, mantenimientos o mejoras en su hogar y profesionales de oficio que ofrecen sus servicios.',
      'Para utilizar la plataforma, el usuario debe ser mayor de edad y contar con capacidad legal para contratar. Los datos consignados en el registro (nombre, correo electrónico y DNI) deben ser veraces, exactos y encontrarse actualizados.',
      'Cada usuario es responsable del resguardo de sus credenciales de acceso y de toda actividad realizada con su cuenta. No está permitido utilizar la plataforma para fines ilícitos, publicar información falsa, suplantar la identidad de terceros o interferir con el funcionamiento del servicio.',
    ],
  },
  {
    id: 'relacion-clientes-profesionales',
    title: '2. Relación entre clientes y profesionales',
    content: [
      'AlToque actúa como un canal de vinculación digital entre clientes y profesionales independientes. La plataforma no presta los oficios, no ejecuta los trabajos y no forma parte de la relación contractual que se celebre entre las partes.',
      'Las condiciones del servicio, el alcance del trabajo, los plazos y el precio final son acordados exclusivamente entre el cliente y el profesional. AlToque puede ofrecer herramientas de cotización y seguimiento, pero no garantiza la concreción de un acuerdo ni la calidad del trabajo contratado.',
    ],
  },
  {
    id: 'responsabilidades-servicios',
    title: '3. Responsabilidades sobre los servicios',
    content: [
      'El profesional se compromete a ejecutar los trabajos presupuestados con diligencia, idoneidad y cumplimiento de la normativa aplicable a su oficio, así como a mantener actualizada la información de su perfil y disponibilidad.',
      'El cliente se compromete a describir con exactitud y buena fe la necesidad planteada, a proporcionar la información necesaria para la prestación del servicio y a abonar el precio acordado en las condiciones convenidas con el profesional.',
    ],
  },
  {
    id: 'tratamiento-datos-personales',
    title: '4. Tratamiento y protección de datos personales',
    content: [
      'AlToque recopila y trata los datos personales necesarios para la creación y administración de cuentas, la prestación del servicio y la comunicación entre clientes y profesionales. El tratamiento se realiza bajo principios de confidencialidad, licitud y finalidad determinada.',
      'Los datos no serán utilizados para fines distintos a los informados ni cedidos a terceros sin consentimiento, salvo obligación legal o requerimiento de autoridad competente. El titular puede solicitar el acceso, la rectificación, la actualización o la eliminación de sus datos personales mediante los canales de contacto de la plataforma.',
    ],
  },
  {
    id: 'uso-de-imagen',
    title: '5. Uso de la imagen de los profesionales',
    content: [
      'Al registrarse como profesional y aceptar estos Términos y Condiciones, el profesional autoriza a AlToque a utilizar, con fines de difusión y publicidad de la plataforma, su foto de perfil, su nombre abreviado (nombre de pila e inicial del apellido), su oficio y la descripción de su perfil, en la página de presentación de la aplicación y en otros materiales promocionales propios de AlToque.',
      'La autorización es gratuita, no exclusiva y se extiende por el tiempo en que la cuenta del profesional permanezca activa. No incluye datos de contacto, documentación ni información de identidad. El profesional puede revocarla en cualquier momento eliminando su foto de perfil o su cuenta, o solicitándolo por los canales oficiales de contacto; AlToque dejará de mostrar su imagen en un plazo razonable.',
    ],
  },
  {
    id: 'deslinde-responsabilidad',
    title: '6. Deslinde y limitación de responsabilidad',
    content: [
      'AlToque no será responsable por los daños directos o indirectos derivados de los trabajos prestados por los profesionales, de los incumplimientos en que incurran las partes ni de las cancelaciones o demoras ajenas a la plataforma.',
      'La plataforma tampoco garantiza la disponibilidad ininterrumpida del servicio y no responde por fallas técnicas, pérdidas de información o interrupciones originadas en causas ajenas a su control razonable.',
    ],
  },
  {
    id: 'vigencia-modificaciones',
    title: '7. Vigencia y modificaciones',
    content: [
      'Estos Términos y Condiciones se encuentran vigentes desde la fecha de su última actualización. AlToque podrá modificarlos cuando resulte necesario para reflejar cambios en el servicio o en la normativa aplicable.',
      'Las modificaciones serán publicadas en esta misma página y, de corresponder, notificadas a los usuarios. El uso continuado de la plataforma después de la publicación implica la aceptación de los términos actualizados.',
      'Para consultas relacionadas con estos Términos y Condiciones, el usuario puede comunicarse con el equipo de AlToque a través de los canales oficiales de contacto.',
    ],
  },
];

export function TermsAndConditionsPage() {
  return (
    <PageContainer as="article" variant="reading" className="py-8 text-brand-ink">
      <header className="mb-8">
        <h1 className="font-heading text-2xl font-bold text-brand-blue sm:text-3xl">
          Términos y Condiciones de Uso
        </h1>
        <p className="mt-2 text-sm text-brand-muted">Última actualización: 23 de noviembre de 2026</p>
        <p className="mt-4 font-figtree text-sm leading-relaxed text-brand-ink sm:text-base">
          Estos Términos y Condiciones regulan el acceso y uso de AlToque por parte de clientes y
          profesionales. Al crear una cuenta y utilizar la plataforma, el usuario declara haber
          leído, comprendido y aceptado las condiciones aquí establecidas.
        </p>
      </header>

      {TERMS_SECTIONS.map((section) => (
        <section key={section.id} id={section.id} className="mb-6 space-y-3">
          <h2 className="font-heading text-lg font-bold text-brand-ink sm:text-xl">
            {section.title}
          </h2>
          {section.content.map((paragraph) => (
            <p key={paragraph} className="font-figtree text-sm leading-relaxed text-brand-ink sm:text-base">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </PageContainer>
  );
}

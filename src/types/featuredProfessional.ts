/** Paridad con `FeaturedProfessionalResponse` del backend. */
export interface FeaturedProfessional {
  /** Nombre de pila e inicial del apellido ("Diego P."). */
  readonly displayName: string;
  readonly tradeName: string | null;
  readonly photoUrl: string;
  readonly description: string | null;
}

// import { Request, Response } from "express";
// import { UserService } from "@/services/user.service";
// import { createError } from "@/middleware/error.handler";

// export class UserController {
//   private readonly userService: UserService;

//   constructor() {
//     this.userService = new UserService();
//   }

//   getUsers = async (_req: Request, res: Response): Promise<void> => {
//     const users = await this.userService.findAll();

//     res.json({
//       success: true,
//       data: users,
//       count: users.length,
//     });
//   };

//   getUserById = async (req: Request, res: Response): Promise<void> => {
//     const { id } = req.params;

//     if (!id || isNaN(Number(id))) {
//       throw createError("ID do usuário inválido", 400);
//     }

//     const user = await this.userService.findById(Number(id));

//     if (!user) {
//       throw createError("Usuário não encontrado", 404);
//     }

//     res.json({
//       success: true,
//       data: user,
//     });
//   };

//   createUser = async (req: Request, res: Response): Promise<void> => {
//     const { name, email } = req.body;

//     if (!name || !email) {
//       throw createError("Nome e email são obrigatórios", 400);
//     }

//     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//     if (!emailRegex.test(email)) {
//       throw createError("Email inválido", 400);
//     }

//     const user = await this.userService.create({ name, email });

//     res.status(201).json({
//       success: true,
//       data: user,
//       message: "Usuário criado com sucesso!",
//     });
//   };

//   updateUser = async (req: Request, res: Response): Promise<void> => {
//     const { id } = req.params;
//     const { name, email } = req.body;

//     if (!id || isNaN(Number(id))) {
//       throw createError("ID do usuário inválido", 400);
//     }

//     if (!name && !email) {
//       throw createError(
//         "Pelo menos um campo deve ser fornecido para atualização",
//         400
//       );
//     }

//     const user = await this.userService.update(Number(id), { name, email });

//     if (!user) {
//       throw createError("Usuário não encontrado", 404);
//     }

//     res.json({
//       success: true,
//       data: user,
//       message: "Usuário atualizado com sucesso!",
//     });
//   };

//   deleteUser = async (req: Request, res: Response): Promise<void> => {
//     const { id } = req.params;

//     if (!id || isNaN(Number(id))) {
//       throw createError("ID do usuário inválido", 400);
//     }

//     const deleted = await this.userService.delete(Number(id));

//     if (!deleted) {
//       throw createError("Usuário não encontrado", 404);
//     }

//     res.json({
//       success: true,
//       message: "Usuário deletado com sucesso!",
//     });
//   };
// }
